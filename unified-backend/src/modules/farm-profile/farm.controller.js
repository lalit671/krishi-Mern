const farmService = require('./farm.service');

class FarmController {
  async createFarmer(req, res) {
    try {
      console.log('[Farm Profile] Received farmer creation request:', req.body);
      const farmer = await farmService.createFarmer(req.body);
      res.status(201).json(farmer);
    } catch (err) {
      console.error('[Farm Profile] Farmer creation error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async createFarm(req, res) {
    try {
      const farm = await farmService.createFarm(req.body);
      res.status(201).json(farm);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getFarms(req, res) {
    try {
      const farms = await farmService.getFarmsByFarmerId(req.params.farmerId);
      res.json(farms);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async deleteFarm(req, res) {
    try {
      const deleted = await farmService.deleteFarm(req.params.farmId);
      res.json({ success: true, deleted });
    } catch (err) {
      if (err.message === 'Farm not found') {
        return res.status(404).json({ error: err.message });
      }
      res.status(500).json({ error: err.message });
    }
  }

  async getTasks(req, res) {
    try {
      const tasks = await farmService.getTasksByFarmerId(req.params.farmerId);
      res.json(tasks);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async deleteTask(req, res) {
    try {
      const result = await farmService.deleteTask(req.params.taskId);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async updateTask(req, res) {
    try {
      const task = await farmService.updateTask(req.params.taskId, req.body.status);
      res.json(task);
    } catch (err) {
      if (err.message === 'Task not found') {
        return res.status(404).json({ error: err.message });
      }
      res.status(500).json({ error: err.message });
    }
  }

  async health(req, res) {
    try {
      const result = await require('../../config/database').query('SELECT NOW()');
      res.json({ 
        status: 'Farm Profile Module is Active', 
        database: 'Connected (PostgreSQL)',
        time: result.rows[0].now
      });
    } catch (err) {
      res.status(500).json({ status: 'Database Error', error: err.message });
    }
  }
}

module.exports = new FarmController();
