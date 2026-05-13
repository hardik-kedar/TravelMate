const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');

// @desc    Get all rides (with filters)
// @route   GET /api/rides
// @access  Private
const getRides = async (req, res) => {
  try {
    const {
      source,
      destination,
      date,
      minPrice,
      maxPrice,
      availableSeats,
      page = 1,
      limit = 10,
    } = req.query;

    let query = { status: 'active' };

    // Add filters
    if (source) {
      query['source.address'] = { $regex: source, $options: 'i' };
    }
    if (destination) {
      query['destination.address'] = { $regex: destination, $options: 'i' };
    }
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.departureTime = { $gte: startDate, $lt: endDate };
    }
    if (minPrice || maxPrice) {
      query.pricePerSeat = {};
      if (minPrice) query.pricePerSeat.$gte = parseFloat(minPrice);
      if (maxPrice) query.pricePerSeat.$lte = parseFloat(maxPrice);
    }
    if (availableSeats) {
      query.availableSeats = { $gte: parseInt(availableSeats) };
    }

    const rides = await Ride.find(query)
      .populate('driver', 'name email phone avatar')
      .populate('vehicle', 'make model color licensePlate capacity')
      .sort({ departureTime: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Ride.countDocuments(query);

    res.json({
      success: true,
      data: rides,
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
      message: 'Server error fetching rides',
    });
  }
};

// @desc    Get single ride
// @route   GET /api/rides/:id
// @access  Private
const getRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate('driver', 'name email phone avatar rating kycStatus')
      .populate('vehicle', 'make model year color licensePlate capacity type verified');

    if (!ride) {
      return res.status(404).json({
        success: false,
        message: 'Ride not found',
      });
    }

    // Get booking count for this ride
    const bookingCount = await Booking.countDocuments({
      ride: req.params.id,
      status: { $in: ['confirmed', 'pending'] },
    });

    const rideWithDetails = {
      ...ride.toObject(),
      bookedSeats: bookingCount,
      remainingSeats: ride.availableSeats - bookingCount,
    };

    res.json({
      success: true,
      data: rideWithDetails,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching ride',
    });
  }
};

// @desc    Create a ride
// @route   POST /api/rides
// @access  Private (Drivers only)
const createRide = async (req, res) => {
  try {
    const {
      vehicle: vehicleId,
      source,
      destination,
      departureTime,
      availableSeats,
      pricePerSeat,
      preferences,
      notes,
      distance,
      duration,
    } = req.body;

    // Check if user is a driver
    if (req.user.role !== 'driver') {
      return res.status(403).json({
        success: false,
        message: 'Only drivers can create rides',
      });
    }

    // Check if vehicle exists and belongs to user
    const vehicle = await Vehicle.findOne({
      _id: vehicleId,
      owner: req.user._id,
    });

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found or does not belong to you',
      });
    }

    // Check if driver has verified KYC
    const driver = await User.findById(req.user._id);
    if (driver.kycStatus !== 'verified') {
      return res.status(403).json({
        success: false,
        message: 'Please complete KYC verification to create rides',
      });
    }

    // Validate departure time (should be in future)
    const departure = new Date(departureTime);
    if (departure <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Departure time must be in the future',
      });
    }

    // Validate seats don't exceed vehicle capacity
    if (availableSeats > vehicle.capacity) {
      return res.status(400).json({
        success: false,
        message: `Available seats cannot exceed vehicle capacity of ${vehicle.capacity}`,
      });
    }

    const ride = await Ride.create({
      driver: req.user._id,
      vehicle: vehicleId,
      source,
      destination,
      departureTime,
      availableSeats,
      pricePerSeat,
      preferences: preferences || {},
      notes,
      distance,
      duration,
    });

    const populatedRide = await Ride.findById(ride._id)
      .populate('driver', 'name email phone avatar')
      .populate('vehicle', 'make model color licensePlate');

    res.status(201).json({
      success: true,
      data: populatedRide,
      message: 'Ride created successfully',
    });
  } catch (error) {
    console.error(error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error creating ride',
    });
  }
};

// @desc    Update ride
// @route   PUT /api/rides/:id
// @access  Private (Driver only)
const updateRide = async (req, res) => {
  try {
    let ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({
        success: false,
        message: 'Ride not found',
      });
    }

    // Check if user owns the ride
    if (ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this ride',
      });
    }

    // Can't update completed or cancelled rides
    if (ride.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update completed or cancelled rides',
      });
    }

    const updatedRide = await Ride.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('driver', 'name email phone avatar')
      .populate('vehicle', 'make model color licensePlate');

    res.json({
      success: true,
      data: updatedRide,
      message: 'Ride updated successfully',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error updating ride',
    });
  }
};

// @desc    Delete/Cancel ride
// @route   DELETE /api/rides/:id
// @access  Private (Driver only)
const deleteRide = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);

    if (!ride) {
      return res.status(404).json({
        success: false,
        message: 'Ride not found',
      });
    }

    // Check if user owns the ride
    if (ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this ride',
      });
    }

    // Check if ride has confirmed bookings
    const confirmedBookings = await Booking.countDocuments({
      ride: req.params.id,
      status: 'confirmed',
    });

    if (confirmedBookings > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete ride with confirmed bookings. Please cancel individual bookings first.',
      });
    }

    await Ride.findByIdAndUpdate(req.params.id, { status: 'cancelled' });

    res.json({
      success: true,
      message: 'Ride cancelled successfully',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting ride',
    });
  }
};

// @desc    Get driver's rides
// @route   GET /api/rides/driver/my-rides
// @access  Private (Driver only)
const getDriverRides = async (req, res) => {
  try {
    const rides = await Ride.find({ driver: req.user._id })
      .populate('vehicle', 'make model color licensePlate')
      .sort({ departureTime: -1 });

    res.json({
      success: true,
      data: rides,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching driver rides',
    });
  }
};

// @desc    Search rides by coordinates
// @route   POST /api/rides/search
// @access  Private
const searchRides = async (req, res) => {
  try {
    const {
      sourceCoords,
      destCoords,
      date,
      maxDistance = 5000, // 5km default
    } = req.body;

    if (!sourceCoords || !destCoords || !date) {
      return res.status(400).json({
        success: false,
        message: 'Please provide source coordinates, destination coordinates, and date',
      });
    }

    const rides = await Ride.findRides(
      [sourceCoords.longitude, sourceCoords.latitude],
      [destCoords.longitude, destCoords.latitude],
      new Date(date),
      maxDistance
    );

    res.json({
      success: true,
      data: rides,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error searching rides',
    });
  }
};

module.exports = {
  getRides,
  getRide,
  createRide,
  updateRide,
  deleteRide,
  getDriverRides,
  searchRides,
};