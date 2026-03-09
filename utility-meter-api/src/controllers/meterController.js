const Meter = require('../models/Meter');
const Reading = require('../models/Reading');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

const meterController = {
  // Get all meters
  async getAllMeters(req, res, next) {
    try {
      const { type, status, city, page = 1, limit = 10 } = req.query;
      
      const where = {};
      if (type) where.type = type;
      if (status) where.status = status;
      if (city) {
        // Postgres JSONB contains
        where.location = { [Op.contains]: { city } };
      }

      const parsedLimit = parseInt(limit, 10);
      const parsedPage = parseInt(page, 10);

      const { count: total, rows: meters } = await Meter.findAndCountAll({
        where,
        limit: parsedLimit,
        offset: (parsedPage - 1) * parsedLimit,
        order: [['createdAt', 'DESC']]
      });

      res.json({
        meters,
        totalPages: Math.ceil(total / parsedLimit),
        currentPage: parsedPage,
        total
      });
    } catch (error) {
      next(error);
    }
  },

  // Get specific meter
  async getMeterById(req, res, next) {
    try {
      const idParam = req.params.id;
      const isNumeric = /^\d+$/.test(idParam);
      
      const condition = [];
      if (isNumeric) {
        condition.push({ id: parseInt(idParam, 10) });
      }
      condition.push({ meterId: idParam });

      const meter = await Meter.findOne({ 
        where: { [Op.or]: condition }
      });

      if (!meter) {
        return res.status(404).json({ error: 'Meter not found' });
      }

      res.json(meter);
    } catch (error) {
      next(error);
    }
  },

  // Create new meter
  async createMeter(req, res, next) {
    try {
      const meterData = req.body;
      
      const existingMeter = await Meter.findOne({ where: { meterId: meterData.meterId } });
      if (existingMeter) {
        return res.status(400).json({ error: 'Meter ID already exists' });
      }

      const meter = await Meter.create(meterData);

      logger.info(`New meter created: ${meter.meterId}`);
      res.status(201).json(meter);
    } catch (error) {
      next(error);
    }
  },

  // Update meter
  async updateMeter(req, res, next) {
    try {
      const updates = req.body;
      const idParam = req.params.id;
      const isNumeric = /^\d+$/.test(idParam);
      
      const condition = [];
      if (isNumeric) {
        condition.push({ id: parseInt(idParam, 10) });
      }
      condition.push({ meterId: idParam });

      const meter = await Meter.findOne({ where: { [Op.or]: condition } });

      if (!meter) {
        return res.status(404).json({ error: 'Meter not found' });
      }

      await meter.update(updates);

      logger.info(`Meter updated: ${meter.meterId}`);
      res.json(meter);
    } catch (error) {
      next(error);
    }
  },

  // Delete meter
  async deleteMeter(req, res, next) {
    try {
      const idParam = req.params.id;
      const isNumeric = /^\d+$/.test(idParam);
      
      const condition = [];
      if (isNumeric) {
        condition.push({ id: parseInt(idParam, 10) });
      }
      condition.push({ meterId: idParam });

      const meter = await Meter.findOne({ where: { [Op.or]: condition } });

      if (!meter) {
        return res.status(404).json({ error: 'Meter not found' });
      }

      await meter.destroy();

      if (req.query.deleteReadings === 'true') {
        await Reading.destroy({ where: { meterId: meter.meterId } });
      }

      logger.info(`Meter deleted: ${meter.meterId}`);
      res.json({ message: 'Meter deleted successfully' });
    } catch (error) {
      next(error);
    }
  },

  // Get meter statistics
  async getMeterStats(req, res, next) {
    try {
      const sequelize = require('../config/database');
      
      const stats = await Meter.findAll({
        attributes: [
          ['type', '_id'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
          [
            sequelize.literal(`SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END)`),
            'activeCount'
          ]
        ],
        group: ['type']
      });

      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
};

module.exports = meterController;
