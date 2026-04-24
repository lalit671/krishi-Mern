const schemesService = require('./schemes.service');

class SchemesController {
  async listSchemes(req, res) {
    try {
      const schemes = schemesService.getAllSchemes();
      res.json(schemes);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async checkEligibility(req, res) {
    try {
      const { farmerId, schemeId } = req.body;
      const result = schemesService.checkEligibility(farmerId, schemeId);
      res.json(result);
    } catch (err) {
      const statusCode = err.message === 'Scheme not found' ? 404 : 500;
      res.status(statusCode).json({ error: err.message });
    }
  }

  async submitClaim(req, res) {
    try {
      const { farmerId, schemeId, documents } = req.body;
      const result = schemesService.submitClaim(farmerId, schemeId, documents);
      res.status(202).json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async health(req, res) {
    const schemes = schemesService.getAllSchemes();
    res.json({ 
      status: 'Gov Scheme Service is running', 
      schemesAvailable: schemes.length 
    });
  }
}

module.exports = new SchemesController();
