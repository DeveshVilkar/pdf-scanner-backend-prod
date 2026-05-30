const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const morgan       = require('morgan');
const rateLimit    = require('express-rate-limit');
const { errorHandler, notFound } = require('./middleware/error.middleware');
const { verifyCognitoToken } = require('./middleware/auth.middleware');
const shippingBillRoutes         = require('./routes/shippingBill.routes');
const logger       = require('./utils/logger');

const app = express();

// Security Headers
app.use(helmet());

// CORS Configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.ALLOWED_ORIGINS?.split(',').map(o => o.trim()) ?? []
    : ['http://localhost:4200', 'http://localhost:3000'],
  methods:     ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400 // 24 hours
}));

// Logging
app.use(morgan('dev', { stream: { write: msg => logger.http(msg.trim()) } }));

// Body Parser
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Rate Limiting
app.use('/api', rateLimit({
  windowMs:        parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
  max:             parseInt(process.env.RATE_LIMIT_MAX       || '100'),
  message:         { success: false, message: 'Too many requests. Try again later.' },
  standardHeaders: true,
  legacyHeaders:   false,
  skip: (req) => req.path === '/health' // Skip health checks
}));

// Health check endpoint (no auth required)
app.get('/health', (_req, res) => res.json({
  success: true,
  status:  'ok',
  uptime:  Math.floor(process.uptime()),
  ts:      new Date().toISOString(),
}));

// Protected routes (Cognito authentication)
app.use('/api/shipping-bills', verifyCognitoToken, shippingBillRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

module.exports = app;
