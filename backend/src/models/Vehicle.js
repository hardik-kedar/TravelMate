const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    make: {
      type: String,
      required: [true, 'Please add vehicle make (e.g. Toyota)'],
    },
    model: {
      type: String,
      required: [true, 'Please add vehicle model (e.g. Camry)'],
    },
    year: {
      type: Number,
      required: [true, 'Please add vehicle year'],
    },
    licensePlate: {
      type: String,
      required: [true, 'Please add license plate'],
      unique: true,
    },
    color: {
      type: String,
      required: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Please add passenger capacity'],
      min: 1,
    },
    type: {
      type: String,
      enum: ['sedan', 'suv', 'hatchback', 'bike'],
      default: 'sedan',
    },
    verified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
