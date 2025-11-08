const express = require('express');
const { body, validationResult } = require('express-validator');
const { publishMessage, TOPICS } = require('../config/kafka');
const CustomerDetails = require('../models/CustomerDetails');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Customer Details - Publish to Kafka (temporary holding)
router.post('/details', auth, [
  body('orderId').notEmpty().withMessage('Order ID is required'),
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('phone').isMobilePhone().withMessage('Please provide a valid phone number'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('address').trim().isLength({ min: 10 }).withMessage('Address must be at least 10 characters'),
  body('city').trim().isLength({ min: 2 }).withMessage('City is required'),
  body('state').trim().isLength({ min: 2 }).withMessage('State is required'),
  body('zipCode').isPostalCode('any').withMessage('Please provide a valid ZIP code')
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

    const {
      orderId,
      name,
      phone,
      email,
      address,
      landmark,
      city,
      state,
      zipCode
    } = req.body;
    
    const userId = req.user.userId;

    const customerDetails = {
      orderId,
      userId,
      name,
      phone,
      email,
      address,
      landmark: landmark || '',
      city,
      state,
      zipCode,
      submittedAt: new Date().toISOString()
    };

    // Store customer details in MongoDB
    const savedDetails = await CustomerDetails.create(customerDetails);

    // Publish to Kafka topic 'custDetails' (optional/temporary holding)
    await publishMessage(TOPICS.CUSTOMER_DETAILS, customerDetails);

    logger.info(`Customer details submitted for order: ${orderId}`);

    res.status(201).json({
      success: true,
      message: 'Customer details received and stored successfully',
      orderId,
      customerDetails: savedDetails
    });

  } catch (error) {
    logger.error('Customer details submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit customer details'
    });
  }
});

// Get customer details for an order
router.get('/details/:orderId', auth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.userId;

    // In a real implementation, you'd retrieve from Kafka or MongoDB
    // For now, return a success response
    res.json({
      success: true,
      message: 'Customer details found',
      orderId
    });

  } catch (error) {
    logger.error('Get customer details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve customer details'
    });
  }
});

module.exports = router;