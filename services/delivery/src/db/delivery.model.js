const mongoose = require('mongoose');

const deliverySchema = new mongoose.Schema(
  {
    messageId: { type: String, required: true, index: true },
    channel: { type: String, required: true },
    to: { type: String, required: true },
    body: { type: String, required: true },
    status: {
      type: String,
      enum: ['IN_PROGRESS', 'DELIVERED', 'FAILED'],
      default: 'IN_PROGRESS',
    },
    attempts: { type: Number, default: 0 },
    traceId: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Delivery', deliverySchema);


