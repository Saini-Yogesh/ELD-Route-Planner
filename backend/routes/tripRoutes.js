const express = require('express');
const router = express.Router();
const { planTrip, getUserTrips, getTripLogs } = require('../controllers/tripController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/plan', protect, planTrip);
router.get('/', protect, getUserTrips);
router.get('/:tripId/logs', protect, getTripLogs);

module.exports = router;
