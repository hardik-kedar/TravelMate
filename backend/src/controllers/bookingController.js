const Booking = require('../models/Booking');
const Ride = require('../models/Ride');
const Payment = require('../models/Payment');
const User = require('../models/User');

// @desc    Get user bookings
// @route   GET /api/bookings
// @access  Private
const getBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    let query = {
      $or: [{ passenger: req.user._id }, { driver: req.user._id }],
    };

    if (status) {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name email phone avatar' },
          { path: 'vehicle', select: 'make model color licensePlate' },
        ],
      })
      .populate('passenger', 'name email phone avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Booking.countDocuments(query);

    res.json({
      success: true,
      data: bookings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching bookings',
    });
  }
};

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private
const getBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name email phone avatar rating' },
          { path: 'vehicle', select: 'make model year color licensePlate capacity' },
        ],
      })
      .populate('passenger', 'name email phone avatar')
      .populate('driver', 'name email phone avatar');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    // Check if user is passenger or driver of this booking
    if (
      booking.passenger._id.toString() !== req.user._id.toString() &&
      booking.driver.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this booking',
      });
    }

    res.json({
      success: true,
      data: booking,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching booking',
    });
  }
};

// @desc    Create booking
// @route   POST /api/bookings
// @access  Private (Passengers only)
const createBooking = async (req, res) => {
  try {
    const { rideId, seatsBooked, paymentMethod, specialRequests } = req.body;

    // Check if user is a passenger
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        success: false,
        message: 'Only passengers can book rides',
      });
    }

    // Get ride details
    const ride = await Ride.findById(rideId).populate('driver');
    if (!ride) {
      return res.status(404).json({
        success: false,
        message: 'Ride not found',
      });
    }

    // Check if ride is active
    if (ride.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'This ride is no longer available',
      });
    }

    // Check if departure time is in future
    if (ride.departureTime <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot book rides that have already departed',
      });
    }

    // Check if passenger is trying to book their own ride
    if (ride.driver._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot book your own ride',
      });
    }

    // Check available seats
    const existingBookings = await Booking.countDocuments({
      ride: rideId,
      status: { $in: ['confirmed', 'pending'] },
    });

    const availableSeats = ride.availableSeats - existingBookings;
    if (seatsBooked > availableSeats) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableSeats} seats available`,
      });
    }

    // Calculate total amount
    const totalAmount = seatsBooked * ride.pricePerSeat;

    // Check if passenger has sufficient wallet balance
    if (paymentMethod === 'wallet') {
      const passenger = await User.findById(req.user._id);
      if (passenger.walletBalance < totalAmount) {
        return res.status(400).json({
          success: false,
          message: 'Insufficient wallet balance',
        });
      }
    }

    // Create booking
    const booking = await Booking.create({
      ride: rideId,
      passenger: req.user._id,
      driver: ride.driver._id,
      seatsBooked,
      totalAmount,
      specialRequests,
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name email phone avatar' },
          { path: 'vehicle', select: 'make model color licensePlate' },
        ],
      })
      .populate('passenger', 'name email phone avatar');

    // Create payment record
    const payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      amount: totalAmount,
      paymentMethod,
      status: paymentMethod === 'wallet' ? 'completed' : 'pending',
    });

    // Update passenger wallet if payment method is wallet
    if (paymentMethod === 'wallet') {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { walletBalance: -totalAmount },
      });

      // Add money to driver's wallet (after deducting platform fee)
      const platformFee = totalAmount * 0.1; // 10% platform fee
      const driverEarnings = totalAmount - platformFee;

      await User.findByIdAndUpdate(ride.driver._id, {
        $inc: { walletBalance: driverEarnings },
      });
    }

    res.status(201).json({
      success: true,
      data: { ...populatedBooking.toObject(), payment },
      message: 'Booking created successfully',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error creating booking',
    });
  }
};

// @desc    Update booking status
// @route   PUT /api/bookings/:id/status
// @access  Private
const updateBookingStatus = async (req, res) => {
  try {
    const { status, cancellationReason } = req.body;

    const booking = await Booking.findById(req.params.id)
      .populate('ride')
      .populate('passenger');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    // Check permissions
    const isPassenger = booking.passenger._id.toString() === req.user._id.toString();
    const isDriver = booking.driver.toString() === req.user._id.toString();

    if (!isPassenger && !isDriver) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this booking',
      });
    }

    // Validate status transitions
    const allowedStatuses = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['completed', 'cancelled'],
      completed: [],
      cancelled: [],
    };

    if (!allowedStatuses[booking.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${booking.status} to ${status}`,
      });
    }

    // Handle cancellations
    if (status === 'cancelled') {
      if (!cancellationReason) {
        return res.status(400).json({
          success: false,
          message: 'Cancellation reason is required',
        });
      }

      booking.cancellationReason = isPassenger
        ? 'passenger_cancelled'
        : 'driver_cancelled';
      booking.cancellationDetails = cancellationReason;

      // Process refund if booking was confirmed and paid
      if (booking.status === 'confirmed' && booking.paymentStatus === 'paid') {
        const refundAmount = booking.totalAmount; // Full refund for now

        // Refund to passenger wallet
        await User.findByIdAndUpdate(booking.passenger._id, {
          $inc: { walletBalance: refundAmount },
        });

        // Deduct from driver wallet
        await User.findByIdAndUpdate(booking.driver, {
          $inc: { walletBalance: -refundAmount },
        });

        // Update payment status
        await Payment.findOneAndUpdate(
          { booking: booking._id },
          {
            status: 'refunded',
            refundAmount,
            refundedAt: new Date(),
          }
        );
      }
    }

    booking.status = status;
    await booking.save();

    const updatedBooking = await Booking.findById(booking._id)
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name email phone avatar' },
          { path: 'vehicle', select: 'make model color licensePlate' },
        ],
      })
      .populate('passenger', 'name email phone avatar');

    res.json({
      success: true,
      data: updatedBooking,
      message: `Booking ${status} successfully`,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error updating booking',
    });
  }
};

// @desc    Cancel booking
// @route   DELETE /api/bookings/:id
// @access  Private (Passenger only)
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    // Check if user is the passenger
    if (booking.passenger.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this booking',
      });
    }

    // Check if booking can be cancelled
    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel this booking',
      });
    }

    // Update booking status
    booking.status = 'cancelled';
    booking.cancellationReason = 'passenger_cancelled';
    await booking.save();

    // Process refund if applicable
    if (booking.paymentStatus === 'paid') {
      const refundAmount = booking.totalAmount;

      await User.findByIdAndUpdate(req.user._id, {
        $inc: { walletBalance: refundAmount },
      });

      await User.findByIdAndUpdate(booking.driver, {
        $inc: { walletBalance: -refundAmount },
      });

      await Payment.findOneAndUpdate(
        { booking: booking._id },
        {
          status: 'refunded',
          refundAmount,
          refundedAt: new Date(),
        }
      );
    }

    res.json({
      success: true,
      message: 'Booking cancelled successfully',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error cancelling booking',
    });
  }
};

module.exports = {
  getBookings,
  getBooking,
  createBooking,
  updateBookingStatus,
  cancelBooking,
};