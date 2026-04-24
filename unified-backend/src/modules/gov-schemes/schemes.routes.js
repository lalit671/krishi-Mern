const express = require('express');
const router = express.Router();
const schemesController = require('./schemes.controller');

router.get('/health', schemesController.health);
router.get('/', schemesController.listSchemes);
router.post('/check-eligibility', schemesController.checkEligibility);
router.post('/claims', schemesController.submitClaim);

module.exports = router;
