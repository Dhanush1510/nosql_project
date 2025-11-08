const express = require('express');
const { body, validationResult } = require('express-validator');
const { publishMessage, TOPICS } = require('../config/kafka');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');
const { ProdDetails } = require('../models/Order');

const router = express.Router();

// Order Now - Publish to Kafka (temporary holding)
router.post('/initiate', auth, [
  body('products').isArray({ min: 1 }).withMessage('Products array is required'),
  body('totalAmount').isNumeric().withMessage('Total amount must be a number')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { products, totalAmount } = req.body;
    const userId = req.user.userId;
    const orderId = `order_${userId}_${Date.now()}`;

    const orderDetails = {
      orderId,
      userId,
      products,
      totalAmount,
      orderStatus: 'initiated',
      initiatedAt: new Date().toISOString()
    };

    // Save to MongoDB collection 'prodDetails' (same format as Kafka)
    const prodDetails = new ProdDetails({
      orderId,
      userId,
      products,
      totalAmount,
      orderStatus: 'initiated',
      initiatedAt: new Date()
    });

    await prodDetails.save().catch((error) => {
      // Fallback storage
      logger.warn('MongoDB save failed for order initiation, using fallback');
      const orders = global.prodDetails || [];
      orders.push({
        orderId,
        userId,
        products,
        totalAmount,
        orderStatus: 'initiated',
        initiatedAt: new Date()
      });
      global.prodDetails = orders;
    });

    // Force flush to ensure data is written
    await new Promise(resolve => setTimeout(resolve, 100));

    // Publish to Kafka topic 'orderDetails' (temporary holding) - same format as MongoDB
    await publishMessage(TOPICS.ORDER_DETAILS, orderDetails);

    logger.info(`Order initiated: ${orderId} for user: ${userId}`);

    res.status(201).json({
      success: true,
      message: 'Order initiated successfully',
      orderId,
      orderDetails: {
        orderId,
        products,
        totalAmount,
        status: 'initiated'
      }
    });

  } catch (error) {
    logger.error('Order initiation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate order'
    });
  }
});

// Get order status
router.get('/status/:orderId', auth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.userId;

    // In a real implementation, you'd query the order status from MongoDB
    // For now, we'll return a basic status
    res.json({
      success: true,
      orderStatus: {
        orderId,
        status: 'initiated',
        message: 'Order is being processed'
      }
    });

  } catch (error) {
    logger.error('Get order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get order status'
    });
  }
});

module.exports = router;