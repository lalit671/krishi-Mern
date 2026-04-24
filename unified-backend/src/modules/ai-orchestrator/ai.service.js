const mlClient = require('../../utils/httpClient');

class AIService {
  /**
   * Invoke AI service
   */
  async invoke(serviceName, data) {
    // Internal advisor service (rule-based)
    if (serviceName === 'advisor') {
      return this.getAdvisorResponse(data.prompt);
    }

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
        // Suitability uses GET with query params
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
   * Internal AI advisor (rule-based responses)
   */
  getAdvisorResponse(prompt) {
    const lowerPrompt = (prompt || '').toLowerCase();
    let advisorResponse = "I'm analyzing your request. Could you specify which crop you are concerned about?";

    if (lowerPrompt.includes('wheat')) {
      advisorResponse = "For Wheat, ensure the soil moisture is maintained at 60-70%. We've noticed a slight temperature rise; consider increasing irrigation frequency this week.";
    } else if (lowerPrompt.includes('disease') || lowerPrompt.includes('yellow')) {
      advisorResponse = "Yellowing leaves can indicate Nitrogen deficiency or early Rust. I recommend taking a photo using our AI Scanner for a precise diagnosis.";
    } else if (lowerPrompt.includes('weather') || lowerPrompt.includes('rain')) {
      advisorResponse = "Our atmospheric data suggests moderate rain in the next 48 hours. Postpone any fertilizer application to avoid runoff.";
    } else if (lowerPrompt.includes('market') || lowerPrompt.includes('price')) {
      advisorResponse = "Market trends show a 5% increase in grain prices in your region. It might be a good time to list your surplus in our Marketplace.";
    }

    return { response: advisorResponse };
  }
}

module.exports = new AIService();
