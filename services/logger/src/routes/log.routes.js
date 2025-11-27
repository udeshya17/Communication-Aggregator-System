const express = require('express');
const { ingestLog } = require('../controllers/log.controller');

const router = express.Router();

router.post('/logs', ingestLog);

module.exports = router;


