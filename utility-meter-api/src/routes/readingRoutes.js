const express = require('express');
const router = express.Router();
const readingController = require('../controllers/readingController');
const { apiKeyAuth } = require('../middleware/auth');
const { validateReading } = require('../middleware/validation');

router.post('/', apiKeyAuth, validateReading, readingController.addReading);
router.get('/stats', readingController.getAggregatedStats);
router.get('/:meterId/latest', readingController.getLatestReading);
router.get('/:meterId', readingController.getMeterReadings);

module.exports = router;
