const axios = require('axios');

const LOGGING_URL = process.env.LOGGING_URL || 'http://localhost:3002/logs';

async function sendLog(entry) {
  try {
    await axios.post(LOGGING_URL, entry);
  } catch (err) {
    console.error('Failed to send log from Delivery Service:', err.message);
  }
}

module.exports = {
  sendLog,
};


