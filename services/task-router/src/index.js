const express = require('express');

const app = express();
const PORT = process.env.PORT || 4001;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'task-router' });
});

app.listen(PORT, () => {
  console.log(`Task Router Service listening on port ${PORT}`);
});


