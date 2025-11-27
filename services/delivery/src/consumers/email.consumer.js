const { kafka } = require('../config/broker');
const Delivery = require('../db/delivery.model');
const { sendLog } = require('../services/logging.service');

const EMAIL_TOPIC = process.env.KAFKA_TOPIC_EMAIL || 'delivery.email';

async function startEmailConsumer() {
  const consumer = kafka.consumer({ groupId: 'delivery-email-group' });

  try {
    await consumer.connect();
    await consumer.subscribe({ topic: EMAIL_TOPIC, fromBeginning: false });

    console.log(`Email consumer subscribed to topic ${EMAIL_TOPIC}`);

    await consumer.run({
      eachMessage: async ({ message }) => {
        const raw = message.value.toString();

        let payload;
        try {
          payload = JSON.parse(raw);
        } catch (err) {
          console.error('Failed to parse email message:', err.message);
          return;
        }

        const {
          messageId,
          channel,
          to,
          body,
          traceId,
        } = payload;

        // Create or update delivery record
        const attemptsIncrement = 1;

        const isSuccess = true; // For now always succeed; could randomize.

        const status = isSuccess ? 'DELIVERED' : 'FAILED';

        await Delivery.findOneAndUpdate(
          { messageId },
          {
            messageId,
            channel: channel || 'email',
            to,
            body,
            traceId,
            $inc: { attempts: attemptsIncrement },
            status,
          },
          { upsert: true, new: true }
        );

        await sendLog({
          timestamp: new Date().toISOString(),
          service: 'delivery-service',
          level: isSuccess ? 'INFO' : 'ERROR',
          traceId,
          spanId: null,
          message: isSuccess
            ? 'Email delivery simulated successfully'
            : 'Email delivery simulation failed',
          meta: { messageId, to },
        });
      },
    });
  } catch (err) {
    console.error('Failed to start email consumer:', err.message);
  }
}

module.exports = {
  startEmailConsumer,
};


