const express = require('express');
const { Sequelize } = require('sequelize');
const sequelize = require('./config/database');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const socketIO = require('socket.io');
const http = require('http');
require('dotenv').config();

const meterRoutes = require('./routes/meterRoutes');
const readingRoutes = require('./routes/readingRoutes');
const { errorHandler } = require('./middleware/errorHandler');
const logger = require('./utils/logger');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Security middleware
app.use(helmet());

// CORS
app.use(cors());

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || 15 * 60 * 1000, 10),
  max: parseInt(process.env.RATE_LIMIT_MAX || 100, 10)
});
app.use('/api', limiter);

// Database connection
sequelize.authenticate().then(async () => {
  logger.info('Connected to Database');
  // Sync models (in production you would use migrations)
  await sequelize.sync({ alter: true });
  
  // Seed data if in test mode and empty
  if (process.env.NODE_ENV === 'test') {
    const Meter = require('./models/Meter');
    const Reading = require('./models/Reading');
    
    const count = await Meter.count();
    if (count === 0) {
      logger.info('Seeding test data...');
      const meters = await Meter.bulkCreate([
        { meterId: 'ELEC-001', type: 'electricity', status: 'active', location: { city: 'New York' }, customerInfo: { name: 'John Doe' } },
        { meterId: 'ELEC-002', type: 'electricity', status: 'active', location: { city: 'London' } },
        { meterId: 'WATR-001', type: 'water', status: 'active', location: { city: 'Paris' } },
        { meterId: 'GAS-001', type: 'gas', status: 'active', location: { city: 'Berlin' } },
      ]);
      
      const readings = [];
      meters.forEach(m => {
        for (let i = 0; i < 5; i++) {
          readings.push({
            meterId: m.meterId,
            value: Math.random() * 100,
            unit: m.type === 'electricity' ? 'kWh' : m.type === 'water' ? 'm3' : 'm3',
            timestamp: new Date(Date.now() - i * 3600000)
          });
        }
      });
      await Reading.bulkCreate(readings);
      logger.info('Test data seeded');
    }
  }
}).then(() => {
  logger.info('Database models synchronized');
}).catch((err) => {
  logger.error('Database connection error:', err.message || err);
  if (process.env.NODE_ENV !== 'test') {
    process.exit(1);
  }
});

// Routes
app.use('/api/meters', meterRoutes);
app.use('/api/readings', readingRoutes);

// Socket.IO for real-time updates
io.on('connection', (socket) => {
  logger.info('New client connected');

  socket.on('subscribeToMeter', (meterId) => {
    socket.join(`meter-${meterId}`);
    logger.info(`Client subscribed to meter: ${meterId}`);
  });

  socket.on('unsubscribeFromMeter', (meterId) => {
    socket.leave(`meter-${meterId}`);
    logger.info(`Client unsubscribed from meter: ${meterId}`);
  });

  socket.on('disconnect', () => {
    logger.info('Client disconnected');
  });
});

// Make io accessible to routes
app.set('io', io);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
});

module.exports = { app, server };
