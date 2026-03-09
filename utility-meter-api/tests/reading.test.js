process.env.NODE_ENV = 'test';
const request = require('supertest');
const { app, server } = require('../src/app');
const sequelize = require('../src/config/database');
const Meter = require('../src/models/Meter');
const Reading = require('../src/models/Reading');

let testMeter;

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
  server.close();
});

beforeEach(async () => {
  await Reading.destroy({ where: {} });
  await Meter.destroy({ where: {} });
  
  testMeter = await Meter.create({
    meterId: 'MTR001',
    type: 'electricity',
    location: { city: 'New York' }
  });
});

describe('Reading API Tests', () => {
  const testReading = {
    meterId: 'MTR001',
    value: 123.45,
    unit: 'kWh',
    quality: 'good'
  };

  test('POST /api/readings - Add new reading', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('x-api-key', process.env.MASTER_API_KEY || 'test-key')
      .send(testReading)
      .expect(201);

    expect(response.body.meterId).toBe(testReading.meterId);
    expect(response.body.value).toBe(123.45);
  });

  test('GET /api/readings/:meterId - Get meter readings', async () => {
    const r = await Reading.create(testReading);
    console.log('Created Reading:', r.toJSON());

    const response = await request(app)
      .get(`/api/readings/${testMeter.meterId}`)
      .expect(200);

    console.log('API Response:', response.body);
    expect(response.body.readings).toHaveLength(1);
    expect(response.body.readings[0].value).toBe(123.45);
  });
});
