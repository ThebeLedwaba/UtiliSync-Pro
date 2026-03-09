#!/bin/bash

# Utility Meter API Project Setup Script
# This script creates a complete Node.js backend service for utility meter data management

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Print colored output
print_message() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running with sudo/root
check_sudo() {
    if [[ $EUID -eq 0 ]]; then
        print_warning "Running as root. It's recommended to run as a regular user."
    fi
}

# Check prerequisites
check_prerequisites() {
    print_message "Checking prerequisites..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js v14 or higher."
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2)
    print_message "Node.js version: $NODE_VERSION"
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm."
        exit 1
    fi
    
    NPM_VERSION=$(npm -v)
    print_message "npm version: $NPM_VERSION"
    
    # Check MongoDB (optional)
    if ! command -v mongod &> /dev/null; then
        print_warning "MongoDB is not installed. You'll need MongoDB running locally or use MongoDB Atlas."
    else
        MONGODB_VERSION=$(mongod --version | head -n1 | cut -d' ' -f3)
        print_message "MongoDB version: $MONGODB_VERSION"
    fi
    
    print_success "Prerequisites check completed"
}

# Create project directory structure
create_project_structure() {
    local PROJECT_NAME=$1
    
    print_message "Creating project structure for $PROJECT_NAME..."
    
    # Create main project directory
    mkdir -p "$PROJECT_NAME"
    cd "$PROJECT_NAME"
    
    # Create directory structure
    mkdir -p src/{controllers,models,routes,middleware,utils}
    mkdir -p tests
    mkdir -p logs
    
    print_success "Project structure created"
}

# Initialize package.json
create_package_json() {
    local PROJECT_NAME=$1
    
    print_message "Creating package.json..."
    
    cat > package.json << EOF
{
  "name": "$PROJECT_NAME",
  "version": "1.0.0",
  "description": "Backend service for utility meter data collection and management",
  "main": "src/app.js",
  "scripts": {
    "start": "node src/app.js",
    "dev": "nodemon src/app.js",
    "test": "jest --coverage",
    "test:watch": "jest --watch",
    "lint": "eslint src/",
    "format": "prettier --write 'src/**/*.js'"
  },
  "keywords": ["iot", "utility-meter", "api", "nodejs", "mongodb"],
  "author": "",
  "license": "MIT"
}
EOF
    
    print_success "package.json created"
}

# Install dependencies
install_dependencies() {
    print_message "Installing dependencies..."
    
    # Production dependencies
    npm install express mongoose dotenv cors helmet express-rate-limit \
                jsonwebtoken bcryptjs joi winston socket.io
    
    # Development dependencies
    npm install --save-dev nodemon jest supertest mongodb-memory-server \
                         eslint prettier
    
    print_success "Dependencies installed"
}

# Create environment file
create_env_file() {
    print_message "Creating environment configuration..."
    
    cat > .env.example << EOF
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/utility_meter_db

# Authentication
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRE=30d
MASTER_API_KEY=your-master-api-key-change-this
API_KEY_HEADER=x-api-key

# Logging
LOG_LEVEL=info

# Rate Limiting
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100
EOF

    cp .env.example .env
    
    print_success "Environment files created"
}

# Create main application file
create_app_file() {
    print_message "Creating main application file..."
    
    cat > src/app.js << 'EOF'
const express = require('express');
const mongoose = require('mongoose');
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
  windowMs: process.env.RATE_LIMIT_WINDOW || 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX || 100
});
app.use('/api', limiter);

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  logger.info('Connected to MongoDB');
}).catch((err) => {
  logger.error('MongoDB connection error:', err);
  process.exit(1);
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
EOF

    print_success "Main application file created"
}

# Create models
create_models() {
    print_message "Creating database models..."
    
    # Meter Model
    cat > src/models/Meter.js << 'EOF'
const mongoose = require('mongoose');

const meterSchema = new mongoose.Schema({
  meterId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: ['electricity', 'water', 'gas']
  },
  location: {
    address: String,
    city: String,
    country: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  customerInfo: {
    name: String,
    email: String,
    phone: String,
    accountNumber: String
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'maintenance'],
    default: 'active'
  },
  installationDate: {
    type: Date,
    default: Date.now
  },
  lastReading: {
    value: Number,
    timestamp: Date
  },
  metadata: {
    manufacturer: String,
    model: String,
    firmwareVersion: String,
    batteryLevel: Number
  },
  settings: {
    readingInterval: {
      type: Number,
      default: 3600
    },
    alertThresholds: {
      min: Number,
      max: Number
    }
  }
}, {
  timestamps: true
});

// Indexes
meterSchema.index({ meterId: 1 });
meterSchema.index({ 'location.city': 1 });
meterSchema.index({ type: 1 });
meterSchema.index({ status: 1 });

module.exports = mongoose.model('Meter', meterSchema);
EOF

    # Reading Model
    cat > src/models/Reading.js << 'EOF'
const mongoose = require('mongoose');

const readingSchema = new mongoose.Schema({
  meterId: {
    type: String,
    required: true,
    index: true
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  value: {
    type: Number,
    required: true
  },
  unit: {
    type: String,
    required: true,
    enum: ['kWh', 'm3', 'ft3', 'gal']
  },
  quality: {
    type: String,
    enum: ['good', 'estimated', 'invalid'],
    default: 'good'
  },
  metadata: {
    temperature: Number,
    pressure: Number,
    signalStrength: Number,
    source: {
      type: String,
      enum: ['manual', 'auto', 'api'],
      default: 'auto'
    }
  }
}, {
  timestamps: true
});

// Compound indexes
readingSchema.index({ meterId: 1, timestamp: -1 });

// Static methods
readingSchema.statics.getLatestReading = function(meterId) {
  return this.findOne({ meterId }).sort({ timestamp: -1 });
};

readingSchema.statics.getReadingsInRange = function(meterId, startDate, endDate) {
  return this.find({
    meterId,
    timestamp: { $gte: startDate, $lte: endDate }
  }).sort({ timestamp: 1 });
};

module.exports = mongoose.model('Reading', readingSchema);
EOF

    print_success "Models created"
}

# Create controllers
create_controllers() {
    print_message "Creating controllers..."
    
    # Meter Controller
    cat > src/controllers/meterController.js << 'EOF'
const Meter = require('../models/Meter');
const Reading = require('../models/Reading');
const logger = require('../utils/logger');

const meterController = {
  // Get all meters
  async getAllMeters(req, res, next) {
    try {
      const { type, status, city, page = 1, limit = 10 } = req.query;
      
      const query = {};
      if (type) query.type = type;
      if (status) query.status = status;
      if (city) query['location.city'] = city;

      const meters = await Meter.find(query)
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .sort({ createdAt: -1 });

      const total = await Meter.countDocuments(query);

      res.json({
        meters,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      });
    } catch (error) {
      next(error);
    }
  },

  // Get specific meter
  async getMeterById(req, res, next) {
    try {
      const meter = await Meter.findOne({ 
        $or: [
          { _id: req.params.id },
          { meterId: req.params.id }
        ]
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
      
      const existingMeter = await Meter.findOne({ meterId: meterData.meterId });
      if (existingMeter) {
        return res.status(400).json({ error: 'Meter ID already exists' });
      }

      const meter = new Meter(meterData);
      await meter.save();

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
      
      const meter = await Meter.findOneAndUpdate(
        { $or: [{ _id: req.params.id }, { meterId: req.params.id }] },
        updates,
        { new: true, runValidators: true }
      );

      if (!meter) {
        return res.status(404).json({ error: 'Meter not found' });
      }

      logger.info(`Meter updated: ${meter.meterId}`);
      res.json(meter);
    } catch (error) {
      next(error);
    }
  },

  // Delete meter
  async deleteMeter(req, res, next) {
    try {
      const meter = await Meter.findOneAndDelete({
        $or: [{ _id: req.params.id }, { meterId: req.params.id }]
      });

      if (!meter) {
        return res.status(404).json({ error: 'Meter not found' });
      }

      if (req.query.deleteReadings === 'true') {
        await Reading.deleteMany({ meterId: meter.meterId });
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
      const stats = await Meter.aggregate([
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 },
            activeCount: {
              $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
            }
          }
        }
      ]);

      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
};

module.exports = meterController;
EOF

    # Reading Controller
    cat > src/controllers/readingController.js << 'EOF'
const Reading = require('../models/Reading');
const Meter = require('../models/Meter');
const logger = require('../utils/logger');

const readingController = {
  // Add new reading
  async addReading(req, res, next) {
    try {
      const readingData = req.body;
      
      const meter = await Meter.findOne({ meterId: readingData.meterId });
      if (!meter) {
        return res.status(404).json({ error: 'Meter not found' });
      }

      const reading = new Reading(readingData);
      await reading.save();

      // Update meter's last reading
      meter.lastReading = {
        value: reading.value,
        timestamp: reading.timestamp
      };
      await meter.save();

      // Emit real-time update
      const io = req.app.get('io');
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

      const query = { meterId };
      
      if (startDate || endDate) {
        query.timestamp = {};
        if (startDate) query.timestamp.$gte = new Date(startDate);
        if (endDate) query.timestamp.$lte = new Date(endDate);
      }

      const readings = await Reading.find(query)
        .sort({ timestamp: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await Reading.countDocuments(query);

      res.json({
        readings,
        total,
        page,
        totalPages: Math.ceil(total / limit)
      });
    } catch (error) {
      next(error);
    }
  },

  // Get latest reading
  async getLatestReading(req, res, next) {
    try {
      const { meterId } = req.params;
      
      const reading = await Reading.findOne({ meterId })
        .sort({ timestamp: -1 });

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
      const query = {};
      
      if (meterId) query.meterId = meterId;

      let groupBy;
      switch(period) {
        case 'hour':
          groupBy = { 
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' },
            day: { $dayOfMonth: '$timestamp' },
            hour: { $hour: '$timestamp' }
          };
          break;
        case 'day':
          groupBy = {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' },
            day: { $dayOfMonth: '$timestamp' }
          };
          break;
        case 'month':
          groupBy = {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' }
          };
          break;
        default:
          groupBy = {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' },
            day: { $dayOfMonth: '$timestamp' }
          };
      }

      const stats = await Reading.aggregate([
        { $match: query },
        {
          $group: {
            _id: groupBy,
            avgValue: { $avg: '$value' },
            maxValue: { $max: '$value' },
            minValue: { $min: '$value' },
            totalReadings: { $sum: 1 },
            sumValue: { $sum: '$value' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]);

      res.json(stats);
    } catch (error) {
      next(error);
    }
  }
};

module.exports = readingController;
EOF

    print_success "Controllers created"
}

# Create routes
create_routes() {
    print_message "Creating routes..."
    
    # Meter Routes
    cat > src/routes/meterRoutes.js << 'EOF'
const express = require('express');
const router = express.Router();
const meterController = require('../controllers/meterController');
const { authenticate } = require('../middleware/auth');
const { validateMeter } = require('../middleware/validation');

// Public routes
router.get('/', meterController.getAllMeters);
router.get('/stats', meterController.getMeterStats);
router.get('/:id', meterController.getMeterById);

// Protected routes
router.post('/', authenticate, validateMeter, meterController.createMeter);
router.put('/:id', authenticate, validateMeter, meterController.updateMeter);
router.delete('/:id', authenticate, meterController.deleteMeter);

module.exports = router;
EOF

    # Reading Routes
    cat > src/routes/readingRoutes.js << 'EOF'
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
EOF

    print_success "Routes created"
}

# Create middleware
create_middleware() {
    print_message "Creating middleware..."
    
    # Auth Middleware
    cat > src/middleware/auth.js << 'EOF'
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

const authenticate = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
};

const apiKeyAuth = (req, res, next) => {
  const apiKey = req.header(process.env.API_KEY_HEADER || 'x-api-key');
  
  if (!apiKey || apiKey !== process.env.MASTER_API_KEY) {
    return res.status(401).json({ error: 'Invalid API key' });
  }
  
  next();
};

module.exports = { authenticate, apiKeyAuth };
EOF

    # Validation Middleware
    cat > src/middleware/validation.js << 'EOF'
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
EOF

    # Error Handler Middleware
    cat > src/middleware/errorHandler.js << 'EOF'
const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  logger.error(err.stack);

  // Mongoose duplicate key error
  if (err.code === 11000) {
    return res.status(400).json({
      error: 'Duplicate field value entered',
      field: Object.keys(err.keyPattern)[0]
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ error: errors });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Invalid token' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Token expired' });
  }

  // Default error
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : err.message;

  res.status(statusCode).json({ error: message });
};

module.exports = { errorHandler };
EOF

    print_success "Middleware created"
}

# Create utilities
create_utils() {
    print_message "Creating utilities..."
    
    # Logger Utility
    cat > src/utils/logger.js << 'EOF'
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;
EOF

    # Database Utility
    cat > src/utils/database.js << 'EOF'
const mongoose = require('mongoose');
const logger = require('./logger');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    logger.info(`MongoDB Connected: ${conn.connection.host}`);
    
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

  } catch (error) {
    logger.error('Database connection failed:', error);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  await mongoose.connection.close();
  logger.info('Database connection closed');
};

module.exports = { connectDB, disconnectDB };
EOF

    print_success "Utilities created"
}

# Create tests
create_tests() {
    print_message "Creating test files..."
    
    # Meter Tests
    cat > tests/meter.test.js << 'EOF'
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const { app } = require('../src/app');
const Meter = require('../src/models/Meter');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await Meter.deleteMany({});
});

describe('Meter API Tests', () => {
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
      .send(testMeter)
      .expect(201);

    expect(response.body.meterId).toBe(testMeter.meterId);
  });

  test('GET /api/meters - Get all meters', async () => {
    await Meter.create(testMeter);

    const response = await request(app)
      .get('/api/meters')
      .expect(200);

    expect(response.body.meters).toHaveLength(1);
  });

  test('GET /api/meters/:id - Get meter by ID', async () => {
    const meter = await Meter.create(testMeter);

    const response = await request(app)
      .get(`/api/meters/${meter._id}`)
      .expect(200);

    expect(response.body.meterId).toBe(testMeter.meterId);
  });
});
EOF

    # Reading Tests
    cat > tests/reading.test.js << 'EOF'
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const { app } = require('../src/app');
const Meter = require('../src/models/Meter');
const Reading = require('../src/models/Reading');

let mongoServer;
let testMeter;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await Meter.deleteMany({});
  await Reading.deleteMany({});
  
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
  });

  test('GET /api/readings/:meterId - Get meter readings', async () => {
    await Reading.create(testReading);

    const response = await request(app)
      .get(`/api/readings/${testMeter.meterId}`)
      .expect(200);

    expect(response.body.readings).toHaveLength(1);
  });
});
EOF

    print_success "Test files created"
}

# Create git files
create_git_files() {
    print_message "Creating git files..."
    
    # .gitignore
    cat > .gitignore << 'EOF'
# Dependencies
node_modules/
package-lock.json
yarn.lock

# Environment files
.env
.env.local
.env.production

# Logs
logs/
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Database
*.db
*.sqlite
mongodata/

# Test coverage
coverage/
.nyc_output/

# Build files
dist/
build/

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS files
.DS_Store
Thumbs.db
EOF

    print_success "Git files created"
}

# Create README
create_readme() {
    local PROJECT_NAME=$1
    
    print_message "Creating README..."
    
    cat > README.md << EOF
# $PROJECT_NAME

A robust backend service for collecting, managing, and analyzing utility meter data (electricity, water, gas) built with Node.js and MongoDB.

## Features

- RESTful API for meter and reading management
- Real-time data ingestion with Socket.IO
- JWT and API key authentication
- Data validation and error handling
- Aggregated statistics and analytics
- Scalable architecture for IoT devices
- Comprehensive test coverage

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT, API Keys
- **Real-time**: Socket.IO
- **Testing**: Jest, Supertest
- **Validation**: Joi
- **Logging**: Winston
- **Security**: Helmet, CORS, Rate Limiting

## Quick Start

1. Install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Set up environment:
\`\`\`bash
cp .env.example .env
# Edit .env with your configuration
\`\`\`

3. Start MongoDB:
\`\`\`bash
# Local MongoDB or use MongoDB Atlas
\`\`\`

4. Run the application:
\`\`\`bash
# Development
npm run dev

# Production
npm start
\`\`\`

## API Endpoints

### Meters
- \`GET /api/meters\` - Get all meters
- \`GET /api/meters/:id\` - Get specific meter
- \`GET /api/meters/stats\` - Get meter statistics
- \`POST /api/meters\` - Create new meter
- \`PUT /api/meters/:id\` - Update meter
- \`DELETE /api/meters/:id\` - Delete meter

### Readings
- \`POST /api/readings\` - Add new reading
- \`GET /api/readings/:meterId\` - Get meter readings
- \`GET /api/readings/:meterId/latest\` - Get latest reading
- \`GET /api/readings/stats\` - Get aggregated statistics

## Testing

\`\`\`bash
# Run tests
npm test

# Run tests with watch mode
npm run test:watch

# View coverage
npm test -- --coverage
\`\`\`

## Project Structure

\`\`\`
$PROJECT_NAME/
├── src/
│   ├── controllers/     # Request handlers
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── middleware/      # Custom middleware
│   ├── utils/           # Utility functions
│   └── app.js           # App entry point
├── tests/               # Test files
├── logs/                # Application logs
├── .env.example         # Environment variables template
└── README.md            # Documentation
\`\`\`

## License

MIT
EOF

    print_success "README created"
}

# Create Docker file (optional)
create_docker_file() {
    print_message "Creating Docker files..."
    
    # Dockerfile
    cat > Dockerfile << 'EOF'
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["node", "src/app.js"]
EOF

    # docker-compose.yml
    cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongodb:27017/utility_meter_db
    depends_on:
      - mongodb
    volumes:
      - ./logs:/app/logs

  mongodb:
    image: mongo:6
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

volumes:
  mongodb_data:
EOF

    print_success "Docker files created"
}

# Main execution
main() {
    clear
    echo "=========================================="
    echo "   Utility Meter API Project Setup"
    echo "=========================================="
    echo ""
    
    # Get project name
    read -p "Enter project name (default: utility-meter-api): " PROJECT_NAME
    PROJECT_NAME=${PROJECT_NAME:-utility-meter-api}
    
    # Confirm setup
    echo ""
    echo "This script will create a new Node.js project: $PROJECT_NAME"
    read -p "Continue? (y/n): " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_message "Setup cancelled"
        exit 0
    fi
    
    # Run setup steps
    check_sudo
    check_prerequisites
    create_project_structure "$PROJECT_NAME"
    create_package_json "$PROJECT_NAME"
    install_dependencies
    create_env_file
    create_app_file
    create_models
    create_controllers
    create_routes
    create_middleware
    create_utils
    create_tests
    create_git_files
    create_readme "$PROJECT_NAME"
    
    # Ask for Docker setup
    echo ""
    read -p "Create Docker files? (y/n): " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        create_docker_file
    fi
    
    # Initialize git repository
    if command -v git &> /dev/null; then
        git init > /dev/null 2>&1
        git add . > /dev/null 2>&1
        git commit -m "Initial commit" > /dev/null 2>&1
        print_success "Git repository initialized"
    fi
    
    echo ""
    echo "=========================================="
    print_success "Project setup completed successfully!"
    echo "=========================================="
    echo ""
    echo "Next steps:"
    echo "1. cd $PROJECT_NAME"
    echo "2. Edit .env file with your configuration"
    echo "3. Make sure MongoDB is running"
    echo "4. Run: npm run dev"
    echo ""
    echo "For more information, check the README.md file"
    echo ""
}

# Run main function
main "$@"
