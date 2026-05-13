const express = require('express');
const router = express.Router();
const {
  getBookings,
  getBooking,
  createBooking,
  updateBookingStatus,
  cancelBooking,
} = require('../controllers/bookingController');

const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Passenger routes
router.get('/', getBookings);
router.get('/:id', getBooking);
router.post('/', authorize('rider'), createBooking);
router.put('/:id/status', updateBookingStatus);
router.delete('/:id', authorize('rider'), cancelBooking);

module.exports = router;