const express = require('express');
const router = express.Router();
const logger = require('../utils/logger');
const { initializeKafka, getKafkaStatus, flushSimulatedTopicsToDB } = require('../config/kafka');

// Endpoint called by frontend when it detects it went offline
router.post('/offline', async (req, res) => {
  try {
    // Initialize kafka module in simulation-capable mode (this prepares durable store)
    const result = await initializeKafka();
    logger.info('Frontend reported offline. Kafka init result:', result);
    return res.json({ ok: true, message: 'Server prepared to buffer events (simulation if no Kafka broker)', result });
  } catch (err) {
    logger.error('Error handling offline notification:', err.message || err);
    return res.status(500).json({ ok: false, error: err.message || String(err) });
  }
});

// Endpoint called by frontend when it detects it came back online
router.post('/online', async (req, res) => {
  try {
    // Attempt to initialize/connect Kafka (will be real if broker available)
    const init = await initializeKafka();
    // Flush any simulated topics to DB
    const flushResult = await flushSimulatedTopicsToDB();
    logger.info('Frontend reported online. Flushed simulated topics:', flushResult);
    return res.json({ ok: true, init, flushResult });
  } catch (err) {
    logger.error('Error handling online notification:', err.message || err);
    return res.status(500).json({ ok: false, error: err.message || String(err) });
  }
});

// Status endpoint for debugging
router.get('/status', (req, res) => {
  try {
    const status = getKafkaStatus();
    return res.json({ ok: true, status });
  } catch (err) {
    logger.error('Failed to get kafka status:', err.message || err);
    return res.status(500).json({ ok: false, error: err.message || String(err) });
  }
});

module.exports = router;
