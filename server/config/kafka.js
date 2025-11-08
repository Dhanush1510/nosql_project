const { Kafka } = require('kafkajs');
const fs = require('fs');
const path = require('path');
const os = require('os');
const logger = require('../utils/logger');

// Lightweight file to persist simulated topics so offline buffer survives restarts
// The path can be overridden by the environment variable SIMULATED_STORE_PATH.
// Default: OS temp directory to avoid nodemon/watchers picking up writes inside project folder
const SIMULATED_STORE = process.env.SIMULATED_STORE_PATH || path.join(os.tmpdir(), 'shopheal_kafka_simulated.json');

let kafka = null;
let producer = null;
let consumer = null;
let isKafkaAvailable = false;
let isInitialized = false; // whether initializeKafka has been attempted

// Kafka topics configuration
const TOPICS = {
  ADD_TO_CART: 'addToCart',
  ORDER_DETAILS: 'orderDetails',
  CUSTOMER_DETAILS: 'custDetails',
  SIGNUP: 'userSignup',
  LOGIN: 'userLogin'
};

// Load persisted simulated topics (durable across restarts)
const loadSimulatedStore = () => {
  try {
    if (fs.existsSync(SIMULATED_STORE)) {
      const raw = fs.readFileSync(SIMULATED_STORE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    logger.warn('Failed to load simulated store:', err.message);
  }
  // default empty structure
  return {
    [TOPICS.ADD_TO_CART]: [],
    [TOPICS.ORDER_DETAILS]: [],
    [TOPICS.CUSTOMER_DETAILS]: [],
    [TOPICS.SIGNUP]: [],
    [TOPICS.LOGIN]: []
  };
};

let simulatedTopics = loadSimulatedStore();

// Keep last persisted string to avoid unnecessary writes which can trigger file watchers
let _lastPersisted = JSON.stringify(simulatedTopics);

const persistSimulatedStore = () => {
  try {
    const payload = JSON.stringify(simulatedTopics, null, 2);
    if (payload === _lastPersisted) return; // no change, avoid touching the file

    // write atomically: write to temp file then rename
    const tmpPath = `${SIMULATED_STORE}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, payload, { encoding: 'utf8' });
    fs.renameSync(tmpPath, SIMULATED_STORE);
    _lastPersisted = payload;
  } catch (err) {
    logger.warn('Failed to persist simulated store:', err.message);
  }
};

// Initialize Kafka connection only when required (on-demand)
const initializeKafka = async () => {
  if (isInitialized) return { ok: isKafkaAvailable };
  isInitialized = true;

  try {
    const brokers = process.env.KAFKA_BROKERS ? process.env.KAFKA_BROKERS.split(',') : ['127.0.0.1:9092'];

    kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || 'shopheal-backend',
      brokers: brokers,
      connectionTimeout: 3000,
      requestTimeout: 25000,
    });

    // Create producer
    producer = kafka.producer({
      maxInFlightRequests: 1,
      idempotent: true,
      transactionTimeout: 30000,
    });

    // Create consumer (only used when flushing/consuming)
    consumer = kafka.consumer({ groupId: 'shopheal-consumer-group' });

    // Connect producer and consumer
    await producer.connect();
    await consumer.connect();

    // Create topics if they don't exist
    await createTopics();

    isKafkaAvailable = true;
    logger.info('Kafka initialized successfully (real mode)');
    return { ok: true };
  } catch (error) {
    // Keep simulation mode available
    isKafkaAvailable = false;
    logger.warn('Kafka initialization failed, falling back to simulation mode:', error.message);
    // Ensure simulatedTopics structure exists
    simulatedTopics = Object.assign({
      [TOPICS.ADD_TO_CART]: [],
      [TOPICS.ORDER_DETAILS]: [],
      [TOPICS.CUSTOMER_DETAILS]: [],
      [TOPICS.SIGNUP]: [],
      [TOPICS.LOGIN]: []
    }, simulatedTopics || {});
    persistSimulatedStore();
    return { ok: false, error: error.message };
  }
};

const createTopics = async () => {
  try {
    const admin = kafka.admin();
    await admin.connect();

    const topicConfigs = Object.values(TOPICS).map(topic => ({
      topic,
      numPartitions: 1,
      replicationFactor: 1,
    }));

    await admin.createTopics({ topics: topicConfigs, waitForLeaders: true });
    await admin.disconnect();
    logger.info('Kafka topics created/verified');
  } catch (error) {
    logger.warn('Topic creation failed:', error.message);
  }
};

const publishMessage = async (topic, message) => {
  try {
    if (isKafkaAvailable && producer) {
      await producer.send({
        topic,
        messages: [{ key: message.id || Date.now().toString(), value: JSON.stringify(message), timestamp: Date.now().toString() }]
      });
      logger.info(`[KAFKA] Message published to topic=${topic} id=${message.id || ''}`);
    } else {
      // Simulation mode (durable to disk)
      if (!simulatedTopics[topic]) simulatedTopics[topic] = [];
      const envelope = { ...message, timestamp: new Date().toISOString(), id: message.id || Date.now().toString() };
      simulatedTopics[topic].push(envelope);
      persistSimulatedStore();
      // Log concise simulated store status so backend terminal shows what's buffered
      const count = (simulatedTopics[topic] || []).length;
      logger.info(`[SIMULATED] Appended to topic=${topic} id=${envelope.id} buffered_count=${count}`);
      // For visibility, also print last buffered item summary
      try {
        const last = simulatedTopics[topic][simulatedTopics[topic].length - 1];
        logger.info(`[SIMULATED] Last buffered ${topic}: ${JSON.stringify({ id: last.id, userId: last.userId, productId: last.productId, quantity: last.quantity })}`);
      } catch (e) {
        // ignore
      }
    }
    return true;
  } catch (error) {
    logger.error(`Failed to publish message to topic ${topic}:`, error.message || error);
    throw error;
  }
};

// Consume real kafka messages - not used for simulated durable store
const consumeMessages = async (topic, callback) => {
  try {
    if (isKafkaAvailable && consumer) {
      await consumer.subscribe({ topic, fromBeginning: true });
      await consumer.run({ eachMessage: async ({ message }) => {
        const data = JSON.parse(message.value.toString());
        await callback(data);
      }});
      return { ok: true };
    }
    // Simulation mode - return the persisted messages
    const messages = simulatedTopics[topic] || [];
    return messages;
  } catch (error) {
    logger.error(`Failed to consume messages from topic ${topic}:`, error.message || error);
    throw error;
  }
};

const getMessagesFromTopic = async (topic) => {
  try {
    if (isKafkaAvailable) {
      const messages = [];
      const consumer = kafka.consumer({ groupId: `debug-consumer-${Date.now()}` });

      await consumer.connect();
      await consumer.subscribe({ topic, fromBeginning: true });

      await new Promise((resolve, reject) => {
        const { events } = consumer;
        let consumptionTimeout;

        const joinHandler = ({ payload }) => {
          consumptionTimeout = setTimeout(() => {
            consumer.disconnect().then(resolve);
          }, 2000);
        };

        const crashHandler = ({ payload }) => {
            consumer.disconnect().then(() => reject(payload.error));
        };

        consumer.on(events.GROUP_JOIN, joinHandler);
        consumer.on(events.CRASH, crashHandler);

        consumer.run({
          eachMessage: async ({ message }) => {
            messages.push(JSON.parse(message.value.toString()));
          },
        }).catch(e => {
            clearTimeout(consumptionTimeout);
            consumer.removeListener(events.GROUP_JOIN, joinHandler);
            consumer.removeListener(events.CRASH, crashHandler);
            reject(e);
        });
      });

      return messages;
    }
    return simulatedTopics[topic] || [];
  } catch (error) {
    logger.error(`Failed to get messages from topic ${topic}:`, error.message || error);
    return [];
  }
};

const clearTopicMessages = async (topic, messageId = null) => {
  try {
    if (isKafkaAvailable) {
      // In real Kafka, acknowledge or commit offsets instead
      logger.info(`In real Kafka mode, messages should be committed/acked: ${topic}`);
    } else {
      if (!simulatedTopics[topic]) simulatedTopics[topic] = [];
      if (messageId) {
        simulatedTopics[topic] = simulatedTopics[topic].filter(msg => msg.id !== messageId);
      } else {
        simulatedTopics[topic] = [];
      }
      persistSimulatedStore();
      logger.info(`Cleared messages from simulated topic: ${topic}`);
    }
  } catch (error) {
    logger.error(`Failed to clear messages from topic ${topic}:`, error.message || error);
  }
};

const removeFromTopic = async (topic, messageId) => {
  try {
    if (isKafkaAvailable) {
      logger.info(`Remove in real Kafka should be handled via consumer/offset commit: ${messageId}`);
    } else {
      simulatedTopics[topic] = (simulatedTopics[topic] || []).filter(msg => msg.id !== messageId);
      persistSimulatedStore();
      logger.info(`Removed message ${messageId} from simulated topic: ${topic}`);
    }
  } catch (error) {
    logger.error(`Failed to remove message from topic ${topic}:`, error.message || error);
  }
};

const getKafkaStatus = () => ({
  isAvailable: isKafkaAvailable,
  mode: isKafkaAvailable ? 'real' : 'simulation',
  topics: TOPICS,
  simulatedCounts: {
    addToCart: (simulatedTopics[TOPICS.ADD_TO_CART] || []).length,
    orderDetails: (simulatedTopics[TOPICS.ORDER_DETAILS] || []).length,
    customerDetails: (simulatedTopics[TOPICS.CUSTOMER_DETAILS] || []).length,
    signup: (simulatedTopics[TOPICS.SIGNUP] || []).length,
    login: (simulatedTopics[TOPICS.LOGIN] || []).length
  }
});

// Flush simulated (durable) topics to MongoDB when connectivity is restored
const flushSimulatedTopicsToDB = async () => {
  try {
    const AddToCartModel = require('../models/Cart').AddToCart;
    const CustModel = require('../models/CustomerDetails');
    const OrderModel = require('../models/Order');

    let flushed = 0;

    // Flush addToCart
    const cartMessages = simulatedTopics[TOPICS.ADD_TO_CART] || [];
    for (const msg of cartMessages) {
      try {
        // Upsert by userId+productId and increment quantity to avoid duplicates
        const filter = { userId: msg.userId, productId: msg.productId };
        const update = {
          $setOnInsert: {
            userId: msg.userId,
            productId: msg.productId,
            productName: msg.productName,
            price: msg.price,
            image: msg.image,
            addedAt: msg.addedAt ? new Date(msg.addedAt) : new Date(),
            selectedOptions: msg.selectedOptions || {}
          },
          $inc: { quantity: msg.quantity || 1 }
        };
        const options = { upsert: true, new: true };
        const res = await AddToCartModel.findOneAndUpdate(filter, update, options);
        if (res) {
          flushed++;
          logger.info(`[FLUSH] addToCart flushed id=${msg.id} user=${msg.userId} product=${msg.productId} qty=${msg.quantity || 1}`);
        }
      } catch (err) {
        logger.error('Failed to flush cart message:', { message: err.message, stack: err.stack, msg });
      }
    }

    // Flush customer details
    const custMessages = simulatedTopics[TOPICS.CUSTOMER_DETAILS] || [];
    for (const msg of custMessages) {
      try {
        await CustModel.create(msg);
        flushed++;
      } catch (err) {
        logger.error('Failed to flush customer message:', { message: err.message, stack: err.stack, msg });
      }
    }

    // Flush order details
    const orderMessages = simulatedTopics[TOPICS.ORDER_DETAILS] || [];
    for (const msg of orderMessages) {
      try {
        await OrderModel.create(msg);
        flushed++;
      } catch (err) {
        logger.error('Failed to flush order message:', { message: err.message, stack: err.stack, msg });
      }
    }

    // Flush signup details
    const signupMessages = simulatedTopics[TOPICS.SIGNUP] || [];
    for (const msg of signupMessages) {
      try {
        const SignupModel = require('../models/User').SigninCredentials;
        await SignupModel.create(msg);
        flushed++;
      } catch (err) {
        logger.error('Failed to flush signup message:', { message: err.message, stack: err.stack, msg });
      }
    }

    // Flush login details
    const loginMessages = simulatedTopics[TOPICS.LOGIN] || [];
    for (const msg of loginMessages) {
      try {
        const LoginModel = require('../models/User').LoginCredentials;
        await LoginModel.create(msg);
        flushed++;
      } catch (err) {
        logger.error('Failed to flush login message:', { message: err.message, stack: err.stack, msg });
      }
    }

    // Clear flushed messages
    simulatedTopics[TOPICS.ADD_TO_CART] = [];
    simulatedTopics[TOPICS.CUSTOMER_DETAILS] = [];
    simulatedTopics[TOPICS.ORDER_DETAILS] = [];
    simulatedTopics[TOPICS.SIGNUP] = [];
    simulatedTopics[TOPICS.LOGIN] = [];
    persistSimulatedStore();
    logger.info(`[FLUSH] Flushed ${flushed} simulated messages to MongoDB and cleared simulated store`);
    return { flushed };
  } catch (error) {
    logger.error('Error flushing simulated topics to DB:', { message: error.message, stack: error.stack });
    return { flushed: 0, error: error.message };
  }
};

module.exports = {
  initializeKafka,
  publishMessage,
  consumeMessages,
  getMessagesFromTopic,
  clearTopicMessages,
  removeFromTopic,
  getKafkaStatus,
  flushSimulatedTopicsToDB,
  TOPICS
};