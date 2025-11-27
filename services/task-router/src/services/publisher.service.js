const { publishMessage } = require('../config/broker');

const EMAIL_TOPIC = process.env.KAFKA_TOPIC_EMAIL || 'delivery.email';
const SMS_TOPIC = process.env.KAFKA_TOPIC_SMS || 'delivery.sms';
const WHATSAPP_TOPIC = process.env.KAFKA_TOPIC_WHATSAPP || 'delivery.whatsapp';

function resolveTopic(channel) {
  switch (channel) {
    case 'email':
      return EMAIL_TOPIC;
    case 'sms':
      return SMS_TOPIC;
    case 'whatsapp':
      return WHATSAPP_TOPIC;
    default:
      return null;
  }
}

async function publishDeliveryMessage(channel, payload) {
  const topic = resolveTopic(channel);

  if (!topic) {
    throw new Error(`Unsupported channel: ${channel}`);
  }

  await publishMessage(topic, payload);
}

module.exports = {
  publishDeliveryMessage,
};


