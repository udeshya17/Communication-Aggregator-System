const express = require('express');
const { getDeliveryByMessageId } = require('../controllers/delivery.controller');

const router = express.Router();

router.get('/deliveries/:messageId', getDeliveryByMessageId);

module.exports = router;


