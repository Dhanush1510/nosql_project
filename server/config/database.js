require('dotenv').config();  // environment variable loading
const mongoose = require('mongoose');  // connect to MongoDB
const logger = require('../utils/logger');  // custom logger for logging messages like errors

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/shopheal_ecommerce';  // connecting to local MongoDB 

    logger.info(`Attempting to connect to MongoDB URI: ${mongoURI}`);

    // Ensure query behavior is predictable
    mongoose.set('strictQuery', false);

    const conn = await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    logger.info(`MongoDB Connected: ${conn.connection.host}`);

    // mark global connection flag
    global.mongoConnected = true;

    mongoose.connection.on('error', (err) => {
      global.mongoConnected = false;
      logger.error('Mongoose connection error:', { message: err.message, stack: err.stack });
    });
    mongoose.connection.on('disconnected', () => {
      global.mongoConnected = false;
      logger.warn('Mongoose disconnected');
    });

    // When connection is established, flush any simulated Kafka messages to DB
    try {
      const kafkaModule = require('./kafka');
      if (kafkaModule && typeof kafkaModule.flushSimulatedTopicsToDB === 'function') {
        // Do not initialize Kafka here. Just attempt to flush any simulated messages
        // to MongoDB if the kafka module exposes the flush function. Kafka lifecycle
        // (connect/reconnect) is managed by the frontend via /api/kafka endpoints.
        kafkaModule.flushSimulatedTopicsToDB().then(result => {
          logger.info('Flushed simulated Kafka topics to DB on connect', result);
        }).catch(err => {
          logger.warn('Failed to flush simulated Kafka topics on connect', { message: err.message });
        });
      }
    } catch (err) {
      logger.warn('Could not flush simulated topics on DB connect:', err.message);
    }
    // Check GridFS availability (patches bucket) and log status
    try {
      const db = mongoose.connection.db;
      const GridFSBucket = mongoose.mongo.GridFSBucket;
      const bucket = new GridFSBucket(db, { bucketName: 'patches' });
      // Try a harmless listing to ensure GridFS is usable
      const files = await db.listCollections({ name: 'patches.files' }).toArray();
      if (files && files.length >= 0) {
        logger.info('GridFS (patches) is available - collections present:', files.length);
      } else {
        logger.warn('GridFS (patches) does not appear to be present yet (this is normal for new DBs)');
      }
    } catch (gErr) {
      logger.warn('GridFS availability check failed:', gErr.message || gErr);
    }
    
    // Create indexes for better performance
    await createIndexes();
    
    return conn;
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    
    // For development in Bolt, we'll continue without MongoDB
    if (process.env.NODE_ENV === 'development') {
      logger.warn('Running in development mode without MongoDB');
      global.mongoConnected = false;
      return null;
    }
    
    process.exit(1);
  }
};

const createIndexes = async () => {
  try {
    const db = mongoose.connection.db;
    
    // Create indexes for better query performance
    await db.collection('loginCredentials').createIndex({ email: 1 }, { unique: true });
    await db.collection('loginCredentials').createIndex({ username: 1 }, { unique: true });
    await db.collection('signinCredentials').createIndex({ email: 1 }, { unique: true });
    await db.collection('addToCart').createIndex({ userId: 1, productId: 1 });
    await db.collection('prodDetails').createIndex({ orderId: 1 });
    await db.collection('custDetails').createIndex({ orderId: 1 });
    await db.collection('payment').createIndex({ orderId: 1 });
    await db.collection('userSignup').createIndex({ email: 1 }, { unique: true });
    await db.collection('userLogin').createIndex({ email: 1 });
    
    logger.info('Database indexes created successfully');
  } catch (error) {
    logger.warn('Index creation failed (this is normal for new databases):', error.message);
  }
};



module.exports = connectDB;
