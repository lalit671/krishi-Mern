const express = require('express');
const router = express.Router();
const fieldController = require('./field.controller');

router.get('/health', fieldController.health);
router.get('/:farmId/telemetry', fieldController.getTelemetry);
router.get('/:farmId/satellite', fieldController.getSatellite);
router.get('/:farmId/advisory', fieldController.getAdvisory);

module.exports = router;
