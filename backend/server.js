const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const accountRoutes = require('./routes/accounts');
const categoryRoutes = require('./routes/categories');
const transactionRoutes = require('./routes/transactions');

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not defined.');
}
if (!process.env.MONGODB_URI) {
  console.error('FATAL: MONGODB_URI environment variable is not defined.');
}

const app = express();

app.use(cors());
app.use(express.json());

let lastDbError = null;

function sanitizeDbError(message) {
  if (!message) return null;
  return String(message).replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb://[redacted]');
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbReadyState = mongoose.connection.readyState;
  res.status(dbReadyState === 1 ? 200 : 503).json({
    status: dbReadyState === 1 ? 'ok' : 'degraded',
    dbConnected: dbReadyState === 1,
    ...(dbReadyState !== 1 && lastDbError ? { dbError: lastDbError } : {}),
  });
});

// Fail fast if database is not connected instead of buffering until timeout
app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      msg: 'Database unavailable. Please ensure MongoDB is running and MONGODB_URI is configured.',
    });
  }
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);

// Global error handler (including malformed JSON payloads)
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ msg: 'Invalid JSON request body' });
  }
  console.error('Unhandled server error:', err);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ msg: 'Server error' });
});

if (process.env.MONGODB_URI) {
  mongoose
    .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
    .then(() => {
      lastDbError = null;
      console.log('Connected to MongoDB');
    })
    .catch((err) => {
      lastDbError = sanitizeDbError(err.message);
      console.error('MongoDB connection error:', lastDbError);
    });
} else {
  lastDbError = 'MONGODB_URI environment variable is not set.';
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
