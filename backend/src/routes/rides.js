const express = require('express');
const router = express.Router();
const {
  getRides,
  getRide,
  createRide,
  updateRide,
  deleteRide,
  getDriverRides,
  searchRides,
} = require('../controllers/rideController');

const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Public routes (authenticated users)
router.get('/', getRides);
router.get('/:id', getRide);
router.post('/search', searchRides);

// Driver only routes
router.post('/', authorize('driver'), createRide);
router.put('/:id', authorize('driver'), updateRide);
router.delete('/:id', authorize('driver'), deleteRide);
router.get('/driver/my-rides', authorize('driver'), getDriverRides);

module.exports = router;