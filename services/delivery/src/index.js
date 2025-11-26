const express = require('express');

const app = express();
const PORT = process.env.PORT || 4002;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'delivery-service' });
});

app.listen(PORT, () => {
  console.log(`Delivery Service listening on port ${PORT}`);
});


