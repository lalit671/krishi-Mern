const express = require('express');
const router = express.Router();
const aiController = require('./ai.controller');

router.get('/health', aiController.health);
router.post('/invoke/:service', aiController.invoke);
router.post('/chat', aiController.chat);

module.exports = router;
