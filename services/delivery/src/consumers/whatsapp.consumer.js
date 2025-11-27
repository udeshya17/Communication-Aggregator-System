const { kafka } = require('../config/broker');
const Delivery = require('../db/delivery.model');
const { sendLog } = require('../services/logging.service');

const WHATSAPP_TOPIC = process.env.KAFKA_TOPIC_WHATSAPP || 'delivery.whatsapp';

async function startWhatsappConsumer() {
  const consumer = kafka.consumer({ groupId: 'delivery-whatsapp-group' });

  try {
    await consumer.connect();
    await consumer.subscribe({ topic: WHATSAPP_TOPIC, fromBeginning: false });

    console.log(`WhatsApp consumer subscribed to topic ${WHATSAPP_TOPIC}`);

    await consumer.run({
      eachMessage: async ({ message }) => {
        const raw = message.value.toString();

        let payload;
        try {
          payload = JSON.parse(raw);
        } catch (err) {
          console.error('Failed to parse whatsapp message:', err.message);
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
            channel: channel || 'whatsapp',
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
            ? 'WhatsApp delivery simulated successfully'
            : 'WhatsApp delivery simulation failed',
          meta: { messageId, to },
        });
      },
    });
  } catch (err) {
    console.error('Failed to start whatsapp consumer:', err.message);
  }
}

module.exports = {
  startWhatsappConsumer,
};


