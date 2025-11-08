// Setting the environment variable for development
const express = require('express');  // used to create web server, routing, and middleware
const cors = require('cors');  // frontend and backend communication
const helmet = require('helmet');  // HTTP headers for security
const rateLimit = require('express-rate-limit');  // to limit repeated requests to public APIs
require('dotenv').config(); // Load environment variables from .env file

const connectDB = require('./config/database'); // MongoDB connection
const kafkaModule = require('./config/kafka'); // Kafka module (initialization deferred)
const errorHandler = require('./middleware/errorHandler'); // Custom error handling middleware - based on the errors thrown, the error messages will be printed from the predefined middleware set
const logger = require('./utils/logger');  // Custom logger using Winston - logs the errros and other essential details

// Import routes
const authRoutes = require('./routes/auth');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/order');
const customerRoutes = require('./routes/customer');
const paymentRoutes = require('./routes/payment');
const kafkaControlRoutes = require('./routes/kafkaControl');
const debugRoutes = require('./routes/debug');
const patchesRoutes = require('./routes/patches');

// Creates an express application
const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5000',  // specifies frontend url
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/order', orderRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/kafka', kafkaControlRoutes);
// Development-only debug routes (do not expose in production)
app.use('/api/debug', debugRoutes);
// GridFS patches endpoint (upload & fetch JS bundles)
app.use('/api/patches', patchesRoutes);

// Test endpoint for backend verification
app.get('/api/test', (req, res) => {
  let kafkaStatus = 'unknown';
  try {
    if (typeof kafkaModule.getKafkaStatus === 'function') kafkaStatus = kafkaModule.getKafkaStatus();
  } catch (e) {
    kafkaStatus = { error: e.message };
  }

  res.json({
    message: 'Backend is working perfectly!',
    timestamp: new Date().toISOString(),
    features: {
      mongodb: 'Connected',
      kafka: kafkaStatus,
      authentication: 'Ready',
      cart: 'Ready',
      orders: 'Ready',
      payments: 'Ready'
    }
  });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
/*
app.all('/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  });
});
*/
// Initialize database and Kafka, then start server
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    logger.info('MongoDB connected successfully');

  // Initialize Kafka at startup
  await kafkaModule.initializeKafka();

    // Start server
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
      logger.info(`Health check: http://localhost:${PORT}/health`);
      logger.info(`Test endpoint: http://localhost:${PORT}/api/test`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};
/*
app.all('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  });
});
*/

startServer();

module.exports = app;  // exporting the app so that it can be used elsewhere