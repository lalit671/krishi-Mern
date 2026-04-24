const express = require('express');
const router = express.Router();
const mlController = require('./ml.controller');

router.get('/health', mlController.health);
router.get('/predict', mlController.predict);

module.exports = router;
