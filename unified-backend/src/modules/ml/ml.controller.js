const mlService = require('./ml.service');

class MLController {
  async predict(req, res) {
    try {
      const { lat, lon } = req.query;
      
      if (!lat || !lon) {
        return res.status(400).json({ error: 'Latitude and longitude are required' });
      }

      const result = await mlService.predict(lat, lon);
      res.json(result);
    } catch (err) {
      console.error('[ML Controller] Error:', err.message);
      res.status(503).json({ 
        error: 'ML service temporarily unavailable',
        message: err.message,
        mlServiceStatus: 'offline'
      });
    }
  }

  async health(req, res) {
    res.json({ 
      status: 'ML Module is running',
      endpoints: ['/predict']
    });
  }
}

module.exports = new MLController();
