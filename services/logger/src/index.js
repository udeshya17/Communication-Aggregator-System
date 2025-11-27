require('dotenv').config();
const express = require('express');
const logRoutes = require('./routes/log.routes');

const app = express();
const PORT = process.env.PORT || 4003;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'logger-service' });
});

app.use('/', logRoutes);

app.listen(PORT, () => {
  console.log(`Logger Service listening on port ${PORT}`);
});

