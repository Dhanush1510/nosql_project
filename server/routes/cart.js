const express = require('express');
const { body, validationResult } = require('express-validator');
const { AddToCart } = require('../models/Cart');
const { publishMessage, removeFromTopic, TOPICS } = require('../config/kafka');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Add item to cart (allows guest adds). If a valid auth token is provided, req.user will be used.
router.post('/add', [
  body('productId').notEmpty().withMessage('Product ID is required'),
  body('productName').notEmpty().withMessage('Product name is required'),
  body('price').isNumeric().withMessage('Price must be a number'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('image').notEmpty().withMessage('Product image is required')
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

  const { productId, productName, price, quantity, selectedOptions, image } = req.body;
  // Determine userId: prefer authenticated user, then provided userId, then generate a guest id
  const userId = (req.user && req.user.userId) || req.body.userId || `guest_${Date.now()}`;

    const cartItem = {
      id: `${userId}_${productId}_${Date.now()}`,
      userId,
      productId,
      productName,
      price,
      quantity,
      selectedOptions: selectedOptions || {},
      image,
      addedAt: new Date()
    };

  // Publish to Kafka topic 'addToCart' (real or simulated)
  await publishMessage(TOPICS.ADD_TO_CART, cartItem);

    // Try to save to MongoDB collection 'addToCart' when connected
    if (global.mongoConnected) {
      try {
        // Upsert by userId + productId to avoid duplicate documents when the same item is added multiple times
        const filter = { userId, productId };
        const update = {
          $setOnInsert: {
            userId,
            productId,
            productName,
            price,
            image,
            addedAt: cartItem.addedAt,
            selectedOptions: cartItem.selectedOptions || {}
          },
          $inc: { quantity: cartItem.quantity }
        };
        const options = { upsert: true, new: true };
        const saved = await AddToCart.findOneAndUpdate(filter, update, options);
        logger.info(`Item added/updated to cart (DB): ${productName} for user: ${userId} (qty: ${saved.quantity})`);
      } catch (dbError) {
        // Log DB error but rely on Kafka simulated topic to persist until flush
        logger.error('MongoDB save failed, message is in Kafka/simulated queue', { message: dbError.message, stack: dbError.stack });
      }
    } else {
      logger.info('MongoDB not connected, item stored in Kafka/simulation for later flush');
    }

    res.status(201).json({
      success: true,
      message: 'Item added to cart successfully',
      cartItem: {
        id: cartItem.id,
        productId,
        productName,
        price,
        quantity,
        selectedOptions,
        image
      }
    });

  } catch (error) {
    logger.error('Add to cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add item to cart'
    });
  }
});

// Remove item from cart
router.delete('/remove/:itemId', auth, async (req, res) => {
  try {
    const { itemId } = req.params;
    const userId = req.user.userId;

    if (!global.mongoConnected) {
      logger.error('Remove from cart failed: MongoDB not connected');
      return res.status(503).json({ success: false, message: 'Service unavailable: database not connected' });
    }

    // Remove from MongoDB
    await AddToCart.findOneAndDelete({ _id: itemId, userId });

    // Remove from Kafka topic
    await removeFromTopic(TOPICS.ADD_TO_CART, itemId);

    logger.info(`Item removed from cart: ${itemId} for user: ${userId}`);

    res.json({
      success: true,
      message: 'Item removed from cart successfully'
    });

  } catch (error) {
    logger.error('Remove from cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove item from cart'
    });
  }
});

// Get user's cart items
router.get('/items', auth, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get items from MongoDB
    if (!global.mongoConnected) {
      logger.error('Get cart items failed: MongoDB not connected');
      return res.status(503).json({ success: false, message: 'Service unavailable: database not connected' });
    }

    const cartItems = await AddToCart.find({ userId, isActive: true });

    res.json({
      success: true,
      cartItems: cartItems.map(item => ({
        id: item._id || item.id,
        productId: item.productId,
        productName: item.productName,
        price: item.price,
        quantity: item.quantity,
        selectedOptions: item.selectedOptions,
        image: item.image,
        addedAt: item.addedAt
      }))
    });

  } catch (error) {
    logger.error('Get cart items error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve cart items'
    });
  }
});

// Update cart item quantity
router.put('/update/:itemId', auth, [
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { itemId } = req.params;
    const { quantity } = req.body;
    const userId = req.user.userId;

    // Update in MongoDB
    if (!global.mongoConnected) {
      logger.error('Update cart item failed: MongoDB not connected');
      return res.status(503).json({ success: false, message: 'Service unavailable: database not connected' });
    }

    const updatedItem = await AddToCart.findOneAndUpdate(
      { _id: itemId, userId },
      { quantity },
      { new: true }
    );

    logger.info(`Cart item updated: ${itemId} quantity: ${quantity}`);

    res.json({
      success: true,
      message: 'Cart item updated successfully'
    });

  } catch (error) {
    logger.error('Update cart item error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update cart item'
    });
  }
});

// Clear entire cart
router.delete('/clear', auth, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Clear from MongoDB
    if (!global.mongoConnected) {
      logger.error('Clear cart failed: MongoDB not connected');
      return res.status(503).json({ success: false, message: 'Service unavailable: database not connected' });
    }

    await AddToCart.deleteMany({ userId });

    logger.info(`Cart cleared for user: ${userId}`);

    res.json({
      success: true,
      message: 'Cart cleared successfully'
    });

  } catch (error) {
    logger.error('Clear cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear cart'
    });
  }
});

module.exports = router;