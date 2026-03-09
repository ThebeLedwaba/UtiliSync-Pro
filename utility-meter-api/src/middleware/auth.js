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
