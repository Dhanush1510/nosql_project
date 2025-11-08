const express = require('express');
const { body, validationResult } = require('express-validator');
const { ProdDetails, CustDetails, Payment } = require('../models/Order');
const { getMessagesFromTopic, clearTopicMessages, TOPICS } = require('../config/kafka');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Process Payment - Final order placement
router.post('/process', auth, [
  body('orderId').notEmpty().withMessage('Order ID is required'),
  body('paymentMethod').isIn(['credit_card', 'debit_card', 'upi', 'net_banking', 'wallet']).withMessage('Invalid payment method')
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

    const { orderId, paymentMethod } = req.body;
    const userId = req.user.userId;

    // Retrieve order details from MongoDB prodDetails collection
    let orderData = await ProdDetails.findOne({ orderId, userId }).catch(() => null);

    // Fallback to global storage if not found in MongoDB
    if (!orderData) {
      const orders = global.prodDetails || [];
      orderData = orders.find(o => o.orderId === orderId && o.userId === userId);
    }

    if (!orderData) {
      return res.status(404).json({
        success: false,
        message: 'Order details not found'
      });
    }

    // Retrieve customer details from MongoDB custDetails collection
    const customerData = await CustDetails.findOne({ orderId, userId }).catch(() => null);

    if (!customerData) {
      return res.status(404).json({
        success: false,
        message: 'Customer details not found'
      });
    }

    // Generate transaction ID
    const transactionId = `txn_${orderId}_${Date.now()}`;

    // Update existing order status to 'confirmed' instead of creating duplicate
    await ProdDetails.findOneAndUpdate(
      { orderId, userId },
      { orderStatus: 'confirmed' },
      { new: true }
    ).catch((error) => {
      logger.warn('MongoDB update failed for prodDetails, using fallback');
      const orders = global.prodDetails || [];
      const existingOrder = orders.find(o => o.orderId === orderId && o.userId === userId);
      if (existingOrder) {
        existingOrder.orderStatus = 'confirmed';
      }
    });

    // Commit customer details to MongoDB collection 'custDetails'
    const custDetails = new CustDetails({
      orderId,
      userId,
      name: customerData.name,
      phone: customerData.phone,
      email: customerData.email,
      address: customerData.address,
      landmark: customerData.landmark,
      city: customerData.city,
      state: customerData.state,
      zipCode: customerData.zipCode
    });

    await custDetails.save().catch((error) => {
      // Fallback storage
      logger.warn('MongoDB save failed for custDetails, using fallback');
      const customers = global.custDetails || [];
      customers.push({
        orderId,
        userId,
        ...customerData,
        createdAt: new Date()
      });
      global.custDetails = customers;
    });

    // Store payment confirmation in MongoDB collection 'payment'
    const payment = new Payment({
      orderId,
      userId,
      amount: orderData.totalAmount,
      paymentStatus: 'completed',
      paymentMethod,
      transactionId,
      customerHasPaid: true
    });

    await payment.save().catch((error) => {
      // Fallback storage
      logger.warn('MongoDB save failed for payment, using fallback');
      const payments = global.payments || [];
      payments.push({
        orderId,
        userId,
        amount: orderData.totalAmount,
        paymentStatus: 'completed',
        paymentMethod,
        transactionId,
        customerHasPaid: true,
        createdAt: new Date()
      });
      global.payments = payments;
    });

    // Note: Data is now permanently stored in MongoDB collections
    // No need to clear Kafka messages as they serve as backup

    logger.info(`Payment processed successfully for order: ${orderId}`);

    res.status(201).json({
      success: true,
      message: 'Payment processed successfully',
      orderDetails: {
        orderId,
        transactionId,
        amount: orderData.totalAmount,
        paymentStatus: 'completed',
        customerHasPaid: true,
        orderDate: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Payment processing error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment processing failed'
    });
  }
});

// Get payment status
router.get('/status/:orderId', auth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.userId;

    // Get payment details from MongoDB
    let payment = await Payment.findOne({ orderId, userId }).catch(() => null);

    // Fallback to in-memory storage
    if (!payment) {
      const payments = global.payments || [];
      payment = payments.find(p => p.orderId === orderId && p.userId === userId);
    }

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found'
      });
    }

    res.json({
      success: true,
      paymentStatus: {
        orderId,
        amount: payment.amount,
        status: payment.paymentStatus,
        customerHasPaid: payment.customerHasPaid,
        transactionId: payment.transactionId,
        paymentDate: payment.paymentDate || payment.createdAt
      }
    });

  } catch (error) {
    logger.error('Get payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve payment status'
    });
  }
});

module.exports = router;