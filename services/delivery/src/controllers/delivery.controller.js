const Delivery = require('../db/delivery.model');

async function getDeliveryByMessageId(req, res) {
  const { messageId } = req.params;

  try {
    const delivery = await Delivery.findOne({ messageId }).lean();

    if (!delivery) {
      return res.status(404).json({
        status: 'not_found',
        message: 'Delivery not found',
      });
    }

    return res.json(delivery);
  } catch (err) {
    console.error('Failed to fetch delivery by messageId:', err.message);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to fetch delivery status',
    });
  }
}

module.exports = {
  getDeliveryByMessageId,
};


