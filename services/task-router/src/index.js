require('dotenv').config();
const express = require('express');
const { initKafka } = require('./config/broker');
const messageRoutes = require('./routes/message.routes');

const app = express();
const PORT = process.env.PORT || 4001;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'task-router' });
});

app.use('/messages', messageRoutes);

app.listen(PORT, () => {
  console.log(`Task Router Service listening on port ${PORT}`);

  initKafka().catch((err) => {
    console.error('Failed to initialize Kafka producer in Task Router:', err.message);
  });
});

