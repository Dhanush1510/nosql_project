const mongoose = require('mongoose');

const customerDetailsSchema = new mongoose.Schema({
  orderId: { type: String, required: true },
  userId: { type: String, required: true },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, required: true },
  address: { type: String, required: true },
  landmark: { type: String },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true },
  submittedAt: { type: Date, default: Date.now }
}, {
  timestamps: true,
  collection: 'custDetails'
});

const CustomerDetails = mongoose.model('CustomerDetails', customerDetailsSchema);

module.exports = CustomerDetails;
