const { DataTypes, Op } = require('sequelize');
const sequelize = require('../config/database');
const Meter = require('./Meter');

const Reading = sequelize.define('Reading', {
  meterId: {
    type: DataTypes.STRING,
    allowNull: false
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  value: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  unit: {
    type: DataTypes.ENUM('kWh', 'm3', 'ft3', 'gal'),
    allowNull: false
  },
  quality: {
    type: DataTypes.ENUM('good', 'estimated', 'invalid'),
    defaultValue: 'good'
  },
  metadata: {
    type: DataTypes.JSONB,
    defaultValue: {
      source: 'auto'
    }
  }
}, {
  timestamps: true,
  indexes: [
    { fields: ['meterId'] },
    { fields: ['timestamp'] },
    { fields: ['meterId', 'timestamp'] }
  ]
});

// Define Relationships
Reading.belongsTo(Meter, { foreignKey: 'meterId', targetKey: 'meterId' });
Meter.hasMany(Reading, { sourceKey: 'meterId', foreignKey: 'meterId' });

// Static methods for compatibility with previous Mongoose logic
Reading.getLatestReading = async function(meterId) {
  return await this.findOne({
    where: { meterId },
    order: [['timestamp', 'DESC']]
  });
};

Reading.getReadingsInRange = async function(meterId, startDate, endDate) {
  return await this.findAll({
    where: {
      meterId,
      timestamp: {
        [Op.between]: [startDate, endDate]
      }
    },
    order: [['timestamp', 'ASC']]
  });
};

module.exports = Reading;
