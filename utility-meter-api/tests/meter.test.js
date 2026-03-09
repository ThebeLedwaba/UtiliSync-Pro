process.env.NODE_ENV = 'test';
const request = require('supertest');
const { app, server } = require('../src/app');
const sequelize = require('../src/config/database');
const Meter = require('../src/models/Meter');

beforeAll(async () => {
  // Use in-memory SQLite database
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
  server.close();
});

beforeEach(async () => {
  // Clear the table before each test
  await Meter.destroy({ where: {} });
});

const jwt = require('jsonwebtoken');

describe('Meter API Tests', () => {
  const testToken = jwt.sign({ id: 'test', role: 'admin' }, process.env.JWT_SECRET || 'test-secret');
  
  const testMeter = {
    meterId: 'MTR001',
    type: 'electricity',
    location: {
      address: '123 Main St',
      city: 'New York',
      country: 'USA'
    }
  };

  test('POST /api/meters - Create new meter', async () => {
    const response = await request(app)
      .post('/api/meters')
      .set('Authorization', `Bearer ${testToken}`)
      .send(testMeter)
      .expect(201);

    expect(response.body.meterId).toBe(testMeter.meterId);
    expect(response.body.location.city).toBe('New York');
  });

  test('GET /api/meters - Get all meters', async () => {
    await Meter.create(testMeter);

    const response = await request(app)
      .get('/api/meters')
      .expect(200);

    expect(response.body.meters).toHaveLength(1);
    expect(response.body.meters[0].meterId).toBe(testMeter.meterId);
  });

  test('GET /api/meters/:id - Get meter by ID', async () => {
    const meter = await Meter.create(testMeter);

    const response = await request(app)
      .get(`/api/meters/${meter.id}`)
      .expect(200);

    expect(response.body.meterId).toBe(testMeter.meterId);
  });
});
