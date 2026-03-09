const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Meter = sequelize.define('Meter', {
  meterId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  type: {
    // In SQLite, ENUM is emulated with text constraints. In Postgres it uses native ENUM.
    type: DataTypes.ENUM('electricity', 'water', 'gas'),
    allowNull: false
  },
  location: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  customerInfo: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'maintenance'),
    defaultValue: 'active'
  },
  installationDate: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  lastReading: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  metadata: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  settings: {
    type: DataTypes.JSONB,
    defaultValue: {
      readingInterval: 3600,
      alertThresholds: {}
    }
  }
}, {
  timestamps: true,
  indexes: [
    { fields: ['meterId'] },
    { fields: ['type'] },
    { fields: ['status'] }
  ]
});

module.exports = Meter;
