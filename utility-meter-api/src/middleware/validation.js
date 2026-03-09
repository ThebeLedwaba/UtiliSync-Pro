const Joi = require('joi');

const meterSchema = Joi.object({
  meterId: Joi.string().required(),
  type: Joi.string().valid('electricity', 'water', 'gas').required(),
  location: Joi.object({
    address: Joi.string(),
    city: Joi.string(),
    country: Joi.string(),
    coordinates: Joi.object({
      latitude: Joi.number().min(-90).max(90),
      longitude: Joi.number().min(-180).max(180)
    })
  }),
  customerInfo: Joi.object({
    name: Joi.string(),
    email: Joi.string().email(),
    phone: Joi.string(),
    accountNumber: Joi.string()
  }),
  status: Joi.string().valid('active', 'inactive', 'maintenance'),
  metadata: Joi.object({
    manufacturer: Joi.string(),
    model: Joi.string(),
    firmwareVersion: Joi.string(),
    batteryLevel: Joi.number().min(0).max(100)
  }),
  settings: Joi.object({
    readingInterval: Joi.number().min(60).max(86400),
    alertThresholds: Joi.object({
      min: Joi.number(),
      max: Joi.number()
    })
  })
});

const readingSchema = Joi.object({
  meterId: Joi.string().required(),
  timestamp: Joi.date().default(Date.now),
  value: Joi.number().required(),
  unit: Joi.string().valid('kWh', 'm3', 'ft3', 'gal').required(),
  quality: Joi.string().valid('good', 'estimated', 'invalid').default('good'),
  metadata: Joi.object({
    temperature: Joi.number(),
    pressure: Joi.number(),
    signalStrength: Joi.number().min(0).max(100),
    source: Joi.string().valid('manual', 'auto', 'api')
  })
});

const validateMeter = (req, res, next) => {
  const { error } = meterSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  next();
};

const validateReading = (req, res, next) => {
  const { error } = readingSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  next();
};

module.exports = { validateMeter, validateReading };
