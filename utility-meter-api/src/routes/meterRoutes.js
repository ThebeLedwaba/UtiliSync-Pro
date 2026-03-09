const express = require('express');
const router = express.Router();
const meterController = require('../controllers/meterController');
const { authenticate } = require('../middleware/auth');
const { validateMeter } = require('../middleware/validation');

// Public routes
router.get('/', meterController.getAllMeters);
router.get('/stats', meterController.getMeterStats);
router.get('/:id', meterController.getMeterById);

// Protected routes
router.post('/', authenticate, validateMeter, meterController.createMeter);
router.put('/:id', authenticate, validateMeter, meterController.updateMeter);
router.delete('/:id', authenticate, meterController.deleteMeter);

module.exports = router;
