const { kafka } = require('../config/broker');
const Delivery = require('../db/delivery.model');
const { sendLog } = require('../services/logging.service');

const SMS_TOPIC = process.env.KAFKA_TOPIC_SMS || 'delivery.sms';

async function startSmsConsumer() {
  const consumer = kafka.consumer({ groupId: 'delivery-sms-group' });

  try {
    await consumer.connect();
    await consumer.subscribe({ topic: SMS_TOPIC, fromBeginning: false });

    console.log(`SMS consumer subscribed to topic ${SMS_TOPIC}`);

    await consumer.run({
      eachMessage: async ({ message }) => {
        const raw = message.value.toString();

        let payload;
        try {
          payload = JSON.parse(raw);
        } catch (err) {
          console.error('Failed to parse sms message:', err.message);
          return;
        }

        const {
          messageId,
          channel,
          to,
          body,
          traceId,
        } = payload;

        const attemptsIncrement = 1;
        const isSuccess = true;
        const status = isSuccess ? 'DELIVERED' : 'FAILED';

        await Delivery.findOneAndUpdate(
          { messageId },
          {
            messageId,
            channel: channel || 'sms',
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
            ? 'SMS delivery simulated successfully'
            : 'SMS delivery simulation failed',
          meta: { messageId, to },
        });
      },
    });
  } catch (err) {
    console.error('Failed to start sms consumer:', err.message);
  }
}

module.exports = {
  startSmsConsumer,
};


