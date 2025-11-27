const { indexLog } = require('../db/elastic');

async function ingestLog(req, res) {
  const logEntry = req.body;

  try {
    await indexLog(logEntry);
  } catch (err) {
    console.error('Failed to index log entry:', err.message);
    return res.status(202).json({
      status: 'accepted_with_error',
      message: 'Log accepted but indexing failed',
    });
  }

  return res.status(201).json({
    status: 'logged',
  });
}

module.exports = {
  ingestLog,
};


