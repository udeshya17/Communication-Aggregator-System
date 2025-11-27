const { Kafka } = require('kafkajs');

const broker = process.env.KAFKA_BROKER || 'localhost:9092';
const clientId = process.env.KAFKA_CLIENT_ID || 'delivery-service';

const kafka = new Kafka({
  clientId,
  brokers: [broker],
});

module.exports = {
  kafka,
};


