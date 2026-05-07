const aiService = require('./ai.service');
const jwt = require('jsonwebtoken');

const GUEST_LIMIT = 5;
// In-memory store: ip -> { count, resetAt }
const guestUsage = new Map();

function getGuestCount(ip) {
  const now = Date.now();
  const entry = guestUsage.get(ip);
  // Reset counter every 24 hours
  if (!entry || now > entry.resetAt) {
    guestUsage.set(ip, { count: 0, resetAt: now + 24 * 60 * 60 * 1000 });
    return 0;
  }
  return entry.count;
}

function incrementGuestCount(ip) {
  const entry = guestUsage.get(ip);
  if (entry) entry.count += 1;
}

class AIController {
  async invoke(req, res) {
    try {
      const serviceName = req.params.service;
      const result = await aiService.invoke(serviceName, req.body);
      res.json({ success: true, ...result });
    } catch (err) {
      console.error('[AI Orchestrator] Error:', err.message);
      const statusCode = err.message.includes('not found') ? 404 : 500;
      res.status(statusCode).json({ error: err.message });
    }
  }

  async chat(req, res) {
    try {
      const { messages, farmerId } = req.body;
      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'messages array is required' });
      }

      // Check if request has a valid JWT (logged-in user)
      const token =
        req.cookies?.krishi_token ||
        req.headers?.authorization?.replace('Bearer ', '');

      let isAuthenticated = false;
      if (token) {
        try {
          jwt.verify(token, process.env.JWT_SECRET);
          isAuthenticated = true;
        } catch (_) {
          isAuthenticated = false;
        }
      }

      // Guest rate limiting
      if (!isAuthenticated) {
        const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
        const count = getGuestCount(ip);
        if (count >= GUEST_LIMIT) {
          return res.status(429).json({
            error: 'GUEST_LIMIT_REACHED',
            message: `Free limit of ${GUEST_LIMIT} messages reached. Please login for unlimited access.`
          });
        }
        incrementGuestCount(ip);
        // Guest gets no farmer context
        const result = await aiService.chat(null, messages);
        return res.json({ success: true, isGuest: true, remaining: GUEST_LIMIT - getGuestCount(ip), ...result });
      }

      // Authenticated — full context-aware response
      const result = await aiService.chat(farmerId, messages);
      res.json({ success: true, isGuest: false, ...result });
    } catch (err) {
      console.error('[AI Chat] Error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async health(req, res) {
    res.json({ 
      status: 'AI Orchestrator is running', 
      endpoints: ['vision', 'suitability', 'crop', 'chat']
    });
  }
}

module.exports = new AIController();
