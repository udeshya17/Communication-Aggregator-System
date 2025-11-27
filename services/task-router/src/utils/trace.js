const { v4: uuidv4 } = require('uuid');

function createTrace() {
  return {
    traceId: uuidv4(),
    spanId: uuidv4(),
  };
}

module.exports = {
  createTrace,
};


