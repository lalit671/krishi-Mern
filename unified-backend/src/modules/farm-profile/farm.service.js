const db = require('../../config/database');

class FarmService {
  /**
   * Create farmer
   */
  async createFarmer(data) {
    const { id, name, mobile, village, primaryCrop } = data;
    
    if (!mobile || !name) {
      throw new Error('Missing required fields: name and mobile are required');
    }
    
    // Check if farmer already exists by mobile
    console.log('[Farm Profile] Checking if farmer exists with mobile:', mobile);
    const existing = await db.query('SELECT * FROM farmers WHERE mobile = $1', [mobile]);
    if (existing.rows.length > 0) {
      console.log('[Farm Profile] Farmer already exists, returning existing record');
      return existing.rows[0];
    }

    // Use provided ID or generate new one
    const farmerId = id || require('crypto').randomUUID();
    console.log('[Farm Profile] Creating new farmer with ID:', farmerId);
    
    const result = await db.query(
      'INSERT INTO farmers (id, name, mobile, village, primary_crop) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [farmerId, name, mobile, village || 'Unknown', primaryCrop || null]
    );

    console.log('[Farm Profile] Farmer created successfully:', result.rows[0].id);
    return result.rows[0];
  }

  /**
   * Create farm
   */
  async createFarm(data) {
    const { farmerId, landSize, landUnit, soilType, irrigationSource, location, primaryCrop } = data;
    
    const locString = typeof location === 'object' ? JSON.stringify(location) : (location || "{}");

    const result = await db.query(
      'INSERT INTO farms (farmer_id, land_size, land_unit, soil_type, irrigation_source, location, primary_crop) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [farmerId, landSize, landUnit, soilType, irrigationSource || 'Tube Well', locString, primaryCrop || 'Wheat']
    );

    const newFarm = result.rows[0];
    
    // Auto-generate lifecycle tasks for this crop
    await this.generateTasksForFarm(newFarm);
    
    return newFarm;
  }

  /**
   * Get farms by farmer ID
   */
  async getFarmsByFarmerId(farmerId) {
    const result = await db.query('SELECT * FROM farms WHERE farmer_id = $1', [farmerId]);
    return result.rows;
  }

  /**
   * Delete farm (and cascade delete tasks)
   */
  async deleteFarm(farmId) {
    // First delete associated tasks
    await db.query('DELETE FROM tasks WHERE farm_id = $1', [farmId]);
    
    // Then delete the farm
    const result = await db.query('DELETE FROM farms WHERE id = $1 RETURNING *', [farmId]);
    
    if (result.rows.length === 0) {
      throw new Error('Farm not found');
    }
    
    return result.rows[0];
  }

  /**
   * Generate tasks for farm based on crop lifecycle
   */
  async generateTasksForFarm(farm) {
    const cropSchedules = {
      'Wheat': [
        { offsetDays: 0, task: 'Pre-sowing Irrigation', category: 'Water', priority: 'High' },
        { offsetDays: 7, task: 'Seed Treatment & Sowing', category: 'Sowing', priority: 'High' },
        { offsetDays: 21, task: 'Top Dressing (Urea)', category: 'Fertilizer', priority: 'Medium' },
        { offsetDays: 45, task: 'Broad-leaf Weeding', category: 'Maintenance', priority: 'Medium' },
        { offsetDays: 65, task: 'Heading Stage Irrigation', category: 'Water', priority: 'High' },
        { offsetDays: 110, task: 'Harvest & Threshing', category: 'Harvest', priority: 'High' }
      ],
      'Rice': [
        { offsetDays: 0, task: 'Field Preparation & Flooding', category: 'Water', priority: 'High' },
        { offsetDays: 7, task: 'Transplanting Seedlings', category: 'Sowing', priority: 'High' },
        { offsetDays: 30, task: 'First Weeding', category: 'Maintenance', priority: 'Medium' },
        { offsetDays: 45, task: 'Nitrogen Application', category: 'Fertilizer', priority: 'High' },
        { offsetDays: 90, task: 'Drain Field', category: 'Water', priority: 'High' },
        { offsetDays: 120, task: 'Harvest', category: 'Harvest', priority: 'High' }
      ],
      'Maize': [
        { offsetDays: 0, task: 'Soil Preparation', category: 'Maintenance', priority: 'High' },
        { offsetDays: 5, task: 'Sowing', category: 'Sowing', priority: 'High' },
        { offsetDays: 20, task: 'First Irrigation', category: 'Water', priority: 'High' },
        { offsetDays: 35, task: 'Fertilizer Application', category: 'Fertilizer', priority: 'Medium' },
        { offsetDays: 90, task: 'Harvest', category: 'Harvest', priority: 'High' }
      ]
    };

    const cropName = farm.primary_crop || 'Wheat';
    const schedule = cropSchedules[cropName] || cropSchedules['Wheat'];
    const addedAt = new Date(farm.created_at || new Date());

    for (const tpl of schedule) {
      const dueDate = new Date(addedAt.getTime() + tpl.offsetDays * 86400000);
      await db.query(
        'INSERT INTO tasks (farm_id, farmer_id, crop, task, category, priority, status, due_date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING',
        [farm.id, farm.farmer_id, cropName, tpl.task, tpl.category, tpl.priority, 'Pending', dueDate.toISOString()]
      );
    }
  }

  /**
   * Get tasks by farmer ID
   */
  async getTasksByFarmerId(farmerId) {
    const result = await db.query(
      'SELECT * FROM tasks WHERE farmer_id = $1 ORDER BY due_date ASC',
      [farmerId]
    );
    return result.rows;
  }

  /**
   * Delete task
   */
  async deleteTask(taskId) {
    await db.query('DELETE FROM tasks WHERE id = $1', [taskId]);
    return { success: true, deleted: taskId };
  }

  /**
   * Update task status
   */
  async updateTask(taskId, status) {
    const result = await db.query(
      'UPDATE tasks SET status = $1 WHERE id = $2 RETURNING *',
      [status || 'Completed', taskId]
    );
    
    if (result.rows.length === 0) {
      throw new Error('Task not found');
    }
    
    return result.rows[0];
  }
}

module.exports = new FarmService();
