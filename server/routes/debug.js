const express = require('express');
const router = express.Router();
const logger = require('../utils/logger');
const { AddToCart } = require('../models/Cart');
const { flushSimulatedTopicsToDB, getKafkaStatus, getMessagesFromTopic } = require('../config/kafka');

// Development-only: insert a sample cart document directly (no auth)
router.post('/insertCart', async (req, res) => {
  try {
    const sample = {
      userId: req.body.userId || 'debug-user',
      productId: req.body.productId || 'debug-prod-1',
      productName: req.body.productName || 'Debug Product',
      price: req.body.price || 9.99,
      quantity: req.body.quantity || 1,
      selectedOptions: req.body.selectedOptions || {},
      image: req.body.image || '',
      addedAt: new Date()
    };

    const doc = await AddToCart.create(sample);
    logger.info('Debug: inserted cart document', doc._id.toString());
    return res.json({ ok: true, insertedId: doc._id });
  } catch (err) {
    logger.error('Debug insertCart failed:', err.message || err);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Trigger flush of simulated topics to DB manually
router.post('/flush', async (req, res) => {
  try {
    const result = await flushSimulatedTopicsToDB();
    return res.json({ ok: true, result });
  } catch (err) {
    logger.error('Debug flush failed:', err.message || err);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Get kafka status
router.get('/kafkaStatus', (req, res) => {
  try {
    const status = getKafkaStatus();
    return res.json({ ok: true, status });
  } catch (err) {
    logger.error('Debug kafkaStatus failed:', err.message || err);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Get messages from a kafka topic
router.get('/kafkatopics/:topic', async (req, res) => {
  try {
    const { topic } = req.params;
    const messages = await getMessagesFromTopic(topic);
    return res.json({ ok: true, topic, messages });
  } catch (err) {
    logger.error(`Debug getMessagesFromTopic failed for topic ${req.params.topic}:`, err.message || err);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
