const aiService = require('./ai.service');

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

  async health(req, res) {
    res.json({ 
      status: 'AI Orchestrator is running', 
      endpoints: ['vision', 'suitability', 'crop', 'advisor']
    });
  }
}

module.exports = new AIController();
