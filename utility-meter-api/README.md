# UtiliSync Pro - Backend API

A robust backend service for collecting, managing, and analyzing# UtiliSync Pro - Monitoring Dashboard (electricity, water, gas) built with Node.js and PostgreSQL.

## Architecture

```mermaid
graph TD
    subgraph "Hardware Layer"
        IoT["IoT Utility Meters"]
    end

    subgraph "Application Layer"
        API["Express API Server"]
        WS["Socket.IO Server"]
    end

    subgraph "Data Layer"
        DB[("PostgreSQL Database")]
    end

    subgraph "Client Layer"
        Web["React Dashboard"]
    end

    IoT -- HTTPS/REST --> API
    IoT -- WebSockets --> WS
    API -- Sequelize ORM --> DB
    WS -- Real-time Updates --> Web
    Web -- REST API Calls --> API
```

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
- **Database**: PostgreSQL with Sequelize ORM
- **Authentication**: JWT, API Keys
- **Real-time**: Socket.IO
- **Testing**: Jest, Supertest
- **Validation**: Joi
- **Logging**: Winston
- **Security**: Helmet, CORS, Rate Limiting

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Set up environment:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Start PostgreSQL:
```bash
# Ensure PostgreSQL is running and database is created
```

4. Seed the database with mock data:
```bash
npm run seed
```

5. Run the application:
```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### Meters
- `GET /api/meters` - Get all meters
- `GET /api/meters/:id` - Get specific meter
- `GET /api/meters/stats` - Get meter statistics
- `POST /api/meters` - Create new meter
- `PUT /api/meters/:id` - Update meter
- `DELETE /api/meters/:id` - Delete meter

### Readings
- `POST /api/readings` - Add new reading
- `GET /api/readings/:meterId` - Get meter readings
- `GET /api/readings/:meterId/latest` - Get latest reading
- `GET /api/readings/stats` - Get aggregated statistics

## Testing

```bash
# Run tests
npm test

# Run tests with watch mode
npm run test:watch

# View coverage
npm test -- --coverage
```

## Project Structure

```
utility-meter-api/
├── src/
│   ├── config/          # Database and app config
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Custom middleware
│   ├── models/          # Sequelize models
│   ├── routes/          # API routes
│   ├── utils/           # Utility functions and seeders
│   └── app.js           # App entry point
├── tests/               # Test files
├── logs/                # Application logs
├── .env.example         # Environment variables template
└── README.md            # Documentation
```

## License

MIT
