const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const morgan       = require('morgan');
const rateLimit    = require('express-rate-limit');
const { errorHandler, notFound } = require('./middleware/error.middleware');
// REMOVE THIS: const { verifyCognitoToken } = require('./middleware/auth.middleware');
const shippingBillRoutes         = require('./routes/shippingBill.routes');
const masterRoutes       = require('./routes/master.routes');
const logger       = require('./utils/logger');

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.ALLOWED_ORIGINS?.split(',').map(o => o.trim()) ?? []
    : ['http://localhost:4200', 'http://localhost:3000'],
  methods:     ['GET', 'POST', 'PUT', 'DELETE','PATCH', 'OPTIONS'],
  credentials: true,
}));

app.use(morgan('dev', { stream: { write: msg => logger.http(msg.trim()) } }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api', rateLimit({
  windowMs:        parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
  max:             parseInt(process.env.RATE_LIMIT_MAX       || '100'),
  message:         { success: false, message: 'Too many requests. Try again later.' },
  standardHeaders: true,
  legacyHeaders:   false,
}));

// Health check
app.get('/health', (_req, res) => res.json({
  success: true,
  status:  'ok',
  uptime:  Math.floor(process.uptime()),
  ts:      new Date().toISOString(),
}));

// All shipping bill routes under /api/shipping-bills
app.use('/api/shipping-bills', shippingBillRoutes);
app.use('/api/master', masterRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
