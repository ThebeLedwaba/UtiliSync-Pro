const sequelize = require('../config/database');
const Meter = require('../models/Meter');
const Reading = require('../models/Reading');

const seedData = async () => {
  try {
    // Sync models
    await sequelize.sync({ force: true });
    console.log('Database synced successfully');

    // Create Mock Meters
    const meters = await Meter.bulkCreate([
      {
        meterId: 'ELEC-DASH-001',
        type: 'electricity',
        location: { floor: '1', area: 'Main Hall' },
        customerInfo: { name: 'Alice Smith' },
        status: 'active',
        settings: { readingInterval: 3600 }
      },
      {
        meterId: 'WATER-DASH-002',
        type: 'water',
        location: { floor: 'G', area: 'Restroom' },
        customerInfo: { name: 'Bob Johnson' },
        status: 'active',
        settings: { readingInterval: 86400 }
      },
      {
        meterId: 'GAS-DASH-003',
        type: 'gas',
        location: { floor: '2', area: 'Kitchen' },
        customerInfo: { name: 'Charlie Davis' },
        status: 'active',
        settings: { readingInterval: 14400 }
      }
    ]);

    console.log('Mock meters created');

    // Create Mock Readings for each meter
    const now = new Date();
    const mockReadings = [];

    meters.forEach((meter) => {
      let unit;
      let baseValue;

      switch (meter.type) {
        case 'electricity':
          unit = 'kWh';
          baseValue = 1000;
          break;
        case 'water':
          unit = 'm3';
          baseValue = 500;
          break;
        case 'gas':
          unit = 'ft3';
          baseValue = 750;
          break;
        default:
          unit = 'units';
          baseValue = 0;
      }

      // Generate 24 hourly readings for each meter
      for (let i = 0; i < 24; i++) {
        const timestamp = new Date(now.getTime() - i * 3600000);
        const value = baseValue + Math.random() * 10;
        
        mockReadings.push({
          meterId: meter.meterId,
          timestamp,
          value,
          unit,
          quality: 'good',
          metadata: { source: 'auto-generated' }
        });
      }
    });

    await Reading.bulkCreate(mockReadings);
    console.log('Mock readings created');

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedData();
