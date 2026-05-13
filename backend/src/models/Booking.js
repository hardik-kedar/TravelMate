const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: true,
    },
    passenger: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    seatsBooked: {
      type: Number,
      required: [true, 'Please specify number of seats'],
      min: 1,
      max: 4,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed'],
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'failed'],
      default: 'pending',
    },
    pickupPoint: {
      address: String,
      coordinates: {
        latitude: Number,
        longitude: Number,
      },
    },
    dropoffPoint: {
      address: String,
      coordinates: {
        latitude: Number,
        longitude: Number,
      },
    },
    specialRequests: {
      type: String,
      maxlength: [200, 'Special requests cannot be more than 200 characters'],
    },
    bookingReference: {
      type: String,
      unique: true,
    },
    cancellationReason: {
      type: String,
      enum: ['passenger_cancelled', 'driver_cancelled', 'no_show', 'other'],
    },
    cancellationDetails: String,
  },
  {
    timestamps: true,
  }
);

// Generate unique booking reference before saving
bookingSchema.pre('save', function (next) {
  if (!this.bookingReference) {
    this.bookingReference = 'BK' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
  }
  next();
});

// Index for efficient queries
bookingSchema.index({ ride: 1, passenger: 1 });
bookingSchema.index({ driver: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ bookingReference: 1 });

// Virtual for ride details
bookingSchema.virtual('rideDetails', {
  ref: 'Ride',
  localField: 'ride',
  foreignField: '_id',
  justOne: true,
});

// Method to calculate total amount
bookingSchema.methods.calculateTotal = function () {
  // This would be called after populating ride
  if (this.ride && this.ride.pricePerSeat) {
    this.totalAmount = this.seatsBooked * this.ride.pricePerSeat;
  }
  return this.totalAmount;
};

// Static method to get bookings for a user
bookingSchema.statics.getUserBookings = function (userId, userType = 'passenger') {
  const field = userType === 'passenger' ? 'passenger' : 'driver';

  return this.find({ [field]: userId })
    .populate({
      path: 'ride',
      populate: [
        { path: 'driver', select: 'name email phone avatar' },
        { path: 'vehicle', select: 'make model color licensePlate' },
      ],
    })
    .populate('passenger', 'name email phone avatar')
    .sort({ createdAt: -1 });
};

module.exports = mongoose.model('Booking', bookingSchema);