const fieldService = require('./field.service');

class FieldController {
  async getTelemetry(req, res) {
    try {
      const data = fieldService.getTelemetry(req.params.farmId);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getSatellite(req, res) {
    try {
      const data = fieldService.getSatellite(req.params.farmId);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getAdvisory(req, res) {
    try {
      const data = fieldService.getAdvisory(req.params.farmId);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async health(req, res) {
    res.json({ 
      status: 'Field Intelligence Service is Active', 
      time: new Date().toISOString() 
    });
  }
}

module.exports = new FieldController();
