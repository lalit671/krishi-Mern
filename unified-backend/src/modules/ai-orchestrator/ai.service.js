const mlClient = require('../../utils/httpClient');
const axios = require('axios');
const db = require('../../config/database');

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_MODEL = 'openai/gpt-4o-mini';

class AIService {
  /**
   * Invoke AI service
   */
  async invoke(serviceName, data) {
    // External ML Engine services
    const serviceEndpoints = {
      vision: '/predict/disease',
      suitability: '/predict',
      crop: '/predict/crop',
    };

    const endpoint = serviceEndpoints[serviceName];
    if (!endpoint) {
      throw new Error(`AI Service '${serviceName}' not found`);
    }

    console.log(`[AI Orchestrator] Invoking ${serviceName} at ${endpoint}`);

    try {
      let response;
      if (serviceName === 'suitability') {
        const params = new URLSearchParams(data).toString();
        response = await mlClient.get(`${endpoint}?${params}`);
      } else {
        response = await mlClient.post(endpoint, data);
      }
      return response.data;
    } catch (error) {
      console.error(`[AI Orchestrator] Error invoking ${serviceName}:`, error.message);
      throw new Error(`AI processing failed: ${error.message}`);
    }
  }

  /**
   * Fetch farmer context from DB
   */
  async getFarmerContext(farmerId) {
    if (!farmerId) return null;
    try {
      const farmerRes = await db.query(
        'SELECT name, village, primary_crop FROM farmers WHERE id = $1',
        [farmerId]
      );
      const farmRes = await db.query(
        'SELECT land_size, land_unit, soil_type, primary_crop, location FROM farms WHERE farmer_id = $1 LIMIT 1',
        [farmerId]
      );
      const taskRes = await db.query(
        `SELECT task, category, status, due_date FROM tasks 
         WHERE farmer_id = $1 AND status = 'Pending' 
         ORDER BY due_date ASC LIMIT 5`,
        [farmerId]
      );

      return {
        farmer: farmerRes.rows[0] || null,
        farm: farmRes.rows[0] || null,
        pendingTasks: taskRes.rows || []
      };
    } catch (err) {
      console.error('[AI Chat] Failed to fetch farmer context:', err.message);
      return null;
    }
  }

  /**
   * Build system prompt with farmer context
   */
  buildSystemPrompt(context) {
    let systemPrompt = `You are Krishi AI, an expert agricultural assistant for Indian farmers on the Krishi 2.0 platform. 
You help farmers with crop advice, disease identification, weather-based decisions, government schemes, marketplace pricing, and farm management.
Always respond in a friendly, practical tone. Keep responses concise and actionable.
If the farmer writes in Hindi or a regional language, respond in the same language.`;

    if (context) {
      const { farmer, farm, pendingTasks } = context;

      if (farmer) {
        systemPrompt += `\n\nFarmer Profile:
- Name: ${farmer.name}
- Village: ${farmer.village || 'Not specified'}
- Primary Crop: ${farmer.primary_crop || 'Not specified'}`;
      }

      if (farm) {
        systemPrompt += `\n\nFarm Details:
- Land Size: ${farm.land_size} ${farm.land_unit}
- Soil Type: ${farm.soil_type}
- Primary Crop: ${farm.primary_crop || 'Not specified'}`;

        if (farm.location) {
          try {
            const loc = typeof farm.location === 'string' ? JSON.parse(farm.location) : farm.location;
            if (loc.lat && loc.lon) {
              systemPrompt += `\n- Location: Lat ${loc.lat}, Lon ${loc.lon}`;
            }
          } catch (_) {}
        }
      }

      if (pendingTasks && pendingTasks.length > 0) {
        systemPrompt += `\n\nUpcoming Farm Tasks:`;
        pendingTasks.forEach(t => {
          const due = new Date(t.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
          systemPrompt += `\n- ${t.task} (${t.category}) — Due: ${due}`;
        });
      }

      systemPrompt += `\n\nUse this context to give personalized advice. If asked about something outside agriculture, politely redirect to farming topics.`;
    }

    return systemPrompt;
  }

  /**
   * Context-aware chat using OpenRouter
   */
  async chat(farmerId, messages) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OpenRouter API key not configured');

    // Fetch farmer context
    const context = await this.getFarmerContext(farmerId);
    const systemPrompt = this.buildSystemPrompt(context);

    // Build messages array for OpenRouter
    const chatMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map(m => ({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.content }))
    ];

    console.log(`[AI Chat] Sending ${chatMessages.length} messages to OpenRouter for farmer: ${farmerId}`);

    const response = await axios.post(
      OPENROUTER_API_URL,
      {
        model: OPENROUTER_MODEL,
        messages: chatMessages,
        max_tokens: 500,
        temperature: 0.7
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://krishi-2-0.vercel.app',
          'X-Title': 'Krishi 2.0'
        },
        timeout: 30000
      }
    );

    const reply = response.data.choices?.[0]?.message?.content;
    if (!reply) throw new Error('Empty response from OpenRouter');

    return { response: reply };
  }
}

module.exports = new AIService();
