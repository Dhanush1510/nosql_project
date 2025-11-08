const mongoose = require('mongoose');

// Add to Cart Schema
const addToCartSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  productId: {
    type: String,
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  },
  selectedOptions: {
    type: Map,
    of: String,
    default: new Map()
  },
  image: {
    type: String,
    required: true
  },
  addedAt: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  collection: 'addToCart'
});

// Compound index for efficient queries
addToCartSchema.index({ userId: 1, productId: 1 });

const AddToCart = mongoose.model('AddToCart', addToCartSchema);

module.exports = {
  AddToCart
};