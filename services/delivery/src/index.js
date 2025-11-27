require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const deliveryRoutes = require('./routes/delivery.routes');
const {
  startEmailConsumer,
} = require('./consumers/email.consumer');
const {
  startSmsConsumer,
} = require('./consumers/sms.consumer');
const {
  startWhatsappConsumer,
} = require('./consumers/whatsapp.consumer');

const app = express();
const PORT = process.env.PORT || 4002;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'delivery-service' });
});

// Delivery status APIs
app.use('/', deliveryRoutes);

async function start() {
  const mongoUri =
    process.env.MONGO_URI || 'mongodb://localhost:27017/aggregator';

  try {
    await mongoose.connect(mongoUri);
    console.log('Delivery Service connected to MongoDB');
  } catch (err) {
    console.error('Failed to connect to MongoDB in Delivery Service:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`Delivery Service listening on port ${PORT}`);
  });

  // Start Kafka consumers after DB + HTTP are up
  startEmailConsumer();
  startSmsConsumer();
  startWhatsappConsumer();
}

start().catch((err) => {
  console.error('Failed to start Delivery Service:', err.message);
});

