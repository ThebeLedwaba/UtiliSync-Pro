const Reading = require('../models/Reading');
const Meter = require('../models/Meter');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

const readingController = {
  // Add new reading
  async addReading(req, res, next) {
    try {
      const readingData = req.body;
      
      const meter = await Meter.findOne({ where: { meterId: readingData.meterId } });
      if (!meter) {
        return res.status(404).json({ error: 'Meter not found' });
      }

      const reading = await Reading.create(readingData);

      // Update meter's last reading
      await meter.update({
        lastReading: {
          value: reading.value,
          timestamp: reading.timestamp
        }
      });

      // Emit real-time update
      const io = req.app.get('io');
      if (io) {
        io.to(`meter-${reading.meterId}`).emit('newReading', reading);

        // Check thresholds
        if (meter.settings?.alertThresholds) {
          const { min, max } = meter.settings.alertThresholds;
          if ((min && reading.value < min) || (max && reading.value > max)) {
            io.emit('alert', {
              meterId: reading.meterId,
              value: reading.value,
              threshold: reading.value < min ? 'min' : 'max',
              timestamp: reading.timestamp
            });
          }
        }
      }

      logger.info(`New reading added for meter: ${reading.meterId}`);
      res.status(201).json(reading);
    } catch (error) {
      next(error);
    }
  },

  // Get readings for a meter
  async getMeterReadings(req, res, next) {
    try {
      const { meterId } = req.params;
      const { startDate, endDate, limit = 100, page = 1 } = req.query;

      const where = { meterId };
      
      if (startDate || endDate) {
        where.timestamp = {};
        if (startDate) where.timestamp[Op.gte] = new Date(startDate);
        if (endDate) where.timestamp[Op.lte] = new Date(endDate);
      }

      const parsedLimit = parseInt(limit, 10);
      const parsedPage = parseInt(page, 10);

      const { count: total, rows: readings } = await Reading.findAndCountAll({
        where,
        order: [['timestamp', 'DESC']],
        limit: parsedLimit,
        offset: (parsedPage - 1) * parsedLimit
      });

      res.json({
        readings,
        total,
        page: parsedPage,
        totalPages: Math.ceil(total / parsedLimit)
      });
    } catch (error) {
      next(error);
    }
  },

  // Get latest reading
  async getLatestReading(req, res, next) {
    try {
      const { meterId } = req.params;
      
      const reading = await Reading.getLatestReading(meterId);

      if (!reading) {
        return res.status(404).json({ error: 'No readings found for this meter' });
      }

      res.json(reading);
    } catch (error) {
      next(error);
    }
  },

  // Get aggregated statistics
  async getAggregatedStats(req, res, next) {
    try {
      const { meterId, period = 'day' } = req.query;
      const where = {};
      
      if (meterId) where.meterId = meterId;

      const sequelize = require('../config/database');
      
      // Determine the truncation level based on period
      let truncPeriod;
      switch(period) {
        case 'hour':
          truncPeriod = 'hour';
          break;
        case 'month':
          truncPeriod = 'month';
          break;
        case 'day':
        default:
          truncPeriod = 'day';
      }

      // SQLite fallback for generic tests if date_trunc doesn't exist
      const isSqlite = sequelize.getDialect() === 'sqlite';
      
      let groupStatement;
      let selectField;
      if (isSqlite) {
        // Simple mock grouping for sqlite memory tests
        selectField = [sequelize.fn('date', sequelize.col('timestamp')), '_id'];
        groupStatement = [sequelize.fn('date', sequelize.col('timestamp'))];
      } else {
        selectField = [sequelize.fn('date_trunc', truncPeriod, sequelize.col('timestamp')), '_id'];
        groupStatement = [sequelize.fn('date_trunc', truncPeriod, sequelize.col('timestamp'))];
      }

      const stats = await Reading.findAll({
        where,
        attributes: [
          selectField,
          [sequelize.fn('AVG', sequelize.col('value')), 'avgValue'],
          [sequelize.fn('MAX', sequelize.col('value')), 'maxValue'],
          [sequelize.fn('MIN', sequelize.col('value')), 'minValue'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'totalReadings'],
          [sequelize.fn('SUM', sequelize.col('value')), 'sumValue']
        ],
        group: groupStatement,
        order: [[groupStatement[0], 'ASC']]
      });

      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
};

module.exports = readingController;
