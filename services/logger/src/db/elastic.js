const { Client } = require('@elastic/elasticsearch');

const elasticUrl = process.env.ELASTIC_URL || 'http://localhost:9200';
const indexName = process.env.ELASTIC_INDEX || 'aggregator-logs';

let client;

function getClient() {
  if (!client) {
    client = new Client({ node: elasticUrl });
  }
  return client;
}

async function indexLog(logEntry) {
  const body = {
    timestamp: logEntry.timestamp || new Date().toISOString(),
    service: logEntry.service || 'unknown',
    level: logEntry.level || 'INFO',
    traceId: logEntry.traceId || null,
    spanId: logEntry.spanId || null,
    message: logEntry.message || '',
    meta: logEntry.meta || {},
  };

  // console.log('LOG:', JSON.stringify(body));

  const es = getClient();

  try {
    await es.index({
      index: indexName,
      document: body,
    });
  } catch (err) {
    console.error('Failed to index log entry in Elasticsearch:', err && err.message ? err.message : err);
    throw err;
  }
}

module.exports = {
  indexLog,
};


