const Joi = require('joi');

const messageSchema = Joi.object({
  id: Joi.string().uuid().optional(),
  channel: Joi.string().valid('email', 'sms', 'whatsapp').required(),
  to: Joi.string().required(),
  body: Joi.string().required(),
  metadata: Joi.object().unknown(true).default({}),
});

function validateMessage(payload) {
  return messageSchema.validate(payload, {
    abortEarly: false,
    stripUnknown: true,
  });
}

module.exports = {
  validateMessage,
};


