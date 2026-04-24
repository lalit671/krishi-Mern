const express = require('express');
const router = express.Router();
const farmController = require('./farm.controller');

// Health check
router.get('/health', farmController.health);

// Farmers
router.post('/farmers', farmController.createFarmer);

// Farms
router.post('/farms', farmController.createFarm);
router.get('/farms/:farmerId', farmController.getFarms);
router.delete('/farms/:farmId', farmController.deleteFarm);

// Tasks
router.get('/tasks/:farmerId', farmController.getTasks);
router.delete('/tasks/:taskId', farmController.deleteTask);
router.patch('/tasks/:taskId', farmController.updateTask);

module.exports = router;
