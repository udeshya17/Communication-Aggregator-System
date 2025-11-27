const { Kafka } = require('kafkajs');

const broker = process.env.KAFKA_BROKER || 'localhost:9092';
const clientId = process.env.KAFKA_CLIENT_ID || 'task-router-service';

const kafka = new Kafka({
  clientId,
  brokers: [broker],
});

const producer = kafka.producer();

async function initKafka() {
  await producer.connect();
  console.log('Task Router Kafka producer connected');
}

async function publishMessage(topic, payload) {
  await producer.send({
    topic,
    messages: [
      {
        value: JSON.stringify(payload),
      },
    ],
  });
}

module.exports = {
  initKafka,
  publishMessage,
};


