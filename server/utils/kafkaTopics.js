const { publishMessage, getMessagesFromTopic, clearTopicMessages, TOPICS } = require('../config/kafka');
const logger = require('./logger');

class KafkaTopicManager {
  // Add to Cart Topic Management
  static async addToCartTopic(data) {
    try {
      await publishMessage(TOPICS.ADD_TO_CART, data);
      logger.info(`Published to addToCart topic: ${data.productId}`);
      return true;
    } catch (error) {
      logger.error('Failed to publish to addToCart topic:', error);
      throw error;
    }
  }

  static async removeFromCartTopic(itemId) {
    try {
      // In simulation mode, this removes the specific message
      const messages = await getMessagesFromTopic(TOPICS.ADD_TO_CART);
      const filteredMessages = messages.filter(msg => msg.id !== itemId);
      
      // Clear and republish filtered messages (simulation)
      await clearTopicMessages(TOPICS.ADD_TO_CART);
      for (const msg of filteredMessages) {
        await publishMessage(TOPICS.ADD_TO_CART, msg);
      }
      
      logger.info(`Removed item ${itemId} from addToCart topic`);
      return true;
    } catch (error) {
      logger.error('Failed to remove from addToCart topic:', error);
      throw error;
    }
  }

  // Order Details Topic Management
  static async addToOrderDetailsTopic(data) {
    try {
      await publishMessage(TOPICS.ORDER_DETAILS, data);
      logger.info(`Published to orderDetails topic: ${data.orderId}`);
      return true;
    } catch (error) {
      logger.error('Failed to publish to orderDetails topic:', error);
      throw error;
    }
  }

  static async getOrderDetailsFromTopic(orderId) {
    try {
      const messages = await getMessagesFromTopic(TOPICS.ORDER_DETAILS);
      return messages.find(msg => msg.orderId === orderId);
    } catch (error) {
      logger.error('Failed to get order details from topic:', error);
      return null;
    }
  }

  // Customer Details Topic Management
  static async addToCustomerDetailsTopic(data) {
    try {
      await publishMessage(TOPICS.CUSTOMER_DETAILS, data);
      logger.info(`Published to custDetails topic: ${data.orderId}`);
      return true;
    } catch (error) {
      logger.error('Failed to publish to custDetails topic:', error);
      throw error;
    }
  }

  static async getCustomerDetailsFromTopic(orderId) {
    try {
      const messages = await getMessagesFromTopic(TOPICS.CUSTOMER_DETAILS);
      return messages.find(msg => msg.orderId === orderId);
    } catch (error) {
      logger.error('Failed to get customer details from topic:', error);
      return null;
    }
  }

  // Clear processed messages
  static async clearProcessedMessages(orderId) {
    try {
      await clearTopicMessages(TOPICS.ORDER_DETAILS, orderId);
      await clearTopicMessages(TOPICS.CUSTOMER_DETAILS, orderId);
      logger.info(`Cleared processed messages for order: ${orderId}`);
      return true;
    } catch (error) {
      logger.error('Failed to clear processed messages:', error);
      throw error;
    }
  }

  // Get all topic statuses
  static async getTopicStatuses() {
    try {
      const addToCartMessages = await getMessagesFromTopic(TOPICS.ADD_TO_CART);
      const orderDetailsMessages = await getMessagesFromTopic(TOPICS.ORDER_DETAILS);
      const customerDetailsMessages = await getMessagesFromTopic(TOPICS.CUSTOMER_DETAILS);

      return {
        addToCart: {
          topic: TOPICS.ADD_TO_CART,
          messageCount: addToCartMessages.length,
          messages: addToCartMessages
        },
        orderDetails: {
          topic: TOPICS.ORDER_DETAILS,
          messageCount: orderDetailsMessages.length,
          messages: orderDetailsMessages
        },
        customerDetails: {
          topic: TOPICS.CUSTOMER_DETAILS,
          messageCount: customerDetailsMessages.length,
          messages: customerDetailsMessages
        }
      };
    } catch (error) {
      logger.error('Failed to get topic statuses:', error);
      return null;
    }
  }
}

module.exports = KafkaTopicManager;