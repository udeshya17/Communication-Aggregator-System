const { v4: uuidv4 } = require('uuid');
const { validateMessage } = require('../utils/validator');
const { createTrace } = require('../utils/trace');
const { publishDeliveryMessage } = require('../services/publisher.service');
const { sendLog } = require('../services/logging.service');

const seenMessages = new Set();

async function createMessage(req, res) {
  const { error, value } = validateMessage(req.body);

  if (error) {
    return res.status(400).json({
      status: 'validation_error',
      errors: error.details.map((d) => d.message),
    });
  }

  const { channel, to, body, metadata } = value;
  let messageId = value.id || uuidv4();

  const { traceId, spanId } = createTrace();

  if (seenMessages.has(messageId)) {
    await sendLog({
      timestamp: new Date().toISOString(),
      service: 'task-router',
      level: 'INFO',
      traceId,
      spanId,
      message: 'Duplicate message ignored',
      meta: { messageId, channel, to },
    });

    return res.status(202).json({
      messageId,
      traceId,
      status: 'duplicate_ignored',
    });
  }

  seenMessages.add(messageId);

  const deliveryPayload = {
    messageId,
    channel,
    to,
    body,
    metadata,
    traceId,
  };

  try {
    await publishDeliveryMessage(channel, deliveryPayload);

    await sendLog({
      timestamp: new Date().toISOString(),
      service: 'task-router',
      level: 'INFO',
      traceId,
      spanId,
      message: 'Message accepted and published',
      meta: { messageId, channel, to },
    });

    return res.status(202).json({
      messageId,
      traceId,
      status: 'queued',
    });
  } catch (err) {
    await sendLog({
      timestamp: new Date().toISOString(),
      service: 'task-router',
      level: 'ERROR',
      traceId,
      spanId,
      message: 'Failed to publish message to broker',
      meta: {
        messageId,
        channel,
        to,
        error: err.message,
      },
    });

    return res.status(500).json({
      status: 'error',
      message: 'Failed to enqueue message for delivery',
    });
  }
}

module.exports = {
  createMessage,
};


