const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
    },
    source: {
      address: {
        type: String,
        required: [true, 'Please add source address'],
      },
      coordinates: {
        latitude: {
          type: Number,
          required: true,
        },
        longitude: {
          type: Number,
          required: true,
        },
      },
    },
    destination: {
      address: {
        type: String,
        required: [true, 'Please add destination address'],
      },
      coordinates: {
        latitude: {
          type: Number,
          required: true,
        },
        longitude: {
          type: Number,
          required: true,
        },
      },
    },
    departureTime: {
      type: Date,
      required: [true, 'Please add departure time'],
    },
    availableSeats: {
      type: Number,
      required: [true, 'Please add available seats'],
      min: 1,
      max: 8,
    },
    pricePerSeat: {
      type: Number,
      required: [true, 'Please add price per seat'],
      min: 0,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
    },
    preferences: {
      smoking: {
        type: Boolean,
        default: false,
      },
      pets: {
        type: Boolean,
        default: false,
      },
      music: {
        type: Boolean,
        default: true,
      },
      airConditioning: {
        type: Boolean,
        default: true,
      },
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot be more than 500 characters'],
    },
    distance: {
      type: Number, // in kilometers
    },
    duration: {
      type: Number, // in minutes
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for efficient queries
rideSchema.index({ 'source.coordinates': '2dsphere' });
rideSchema.index({ 'destination.coordinates': '2dsphere' });
rideSchema.index({ departureTime: 1 });
rideSchema.index({ status: 1 });

// Virtual for available seats calculation
rideSchema.virtual('bookedSeats', {
  ref: 'Booking',
  localField: '_id',
  foreignField: 'ride',
  count: true,
  match: { status: { $in: ['confirmed', 'pending'] } },
});

// Virtual for calculating remaining seats
rideSchema.virtual('remainingSeats').get(function () {
  return this.availableSeats - (this.bookedSeats || 0);
});

// Static method to find rides by route and date
rideSchema.statics.findRides = function (sourceCoords, destCoords, date, maxDistance = 5000) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  return this.find({
    status: 'active',
    departureTime: {
      $gte: startOfDay,
      $lte: endOfDay,
    },
    'source.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: sourceCoords,
        },
        $maxDistance: maxDistance,
      },
    },
    'destination.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: destCoords,
        },
        $maxDistance: maxDistance,
      },
    },
  })
  .populate('driver', 'name email phone avatar rating')
  .populate('vehicle', 'make model color licensePlate')
  .sort({ departureTime: 1 });
};

module.exports = mongoose.model('Ride', rideSchema);