const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR'],
    },
    paymentMethod: {
      type: String,
      enum: ['wallet', 'card', 'upi', 'net_banking', 'cash'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled'],
      default: 'pending',
    },
    transactionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    paymentGateway: {
      type: String,
      enum: ['razorpay', 'stripe', 'paypal', 'wallet'],
    },
    gatewayResponse: {
      type: mongoose.Schema.Types.Mixed,
    },
    refundAmount: {
      type: Number,
      default: 0,
    },
    refundReason: {
      type: String,
      enum: ['booking_cancelled', 'ride_cancelled', 'partial_refund', 'full_refund'],
    },
    processedAt: Date,
    refundedAt: Date,
  },
  {
    timestamps: true,
  }
);

// Generate transaction ID before saving
paymentSchema.pre('save', function (next) {
  if (!this.transactionId && this.status === 'completed') {
    this.transactionId = 'TXN' + Date.now() + Math.random().toString(36).substr(2, 8).toUpperCase();
    this.processedAt = new Date();
  }
  next();
});

// Index for efficient queries
paymentSchema.index({ booking: 1 });
paymentSchema.index({ user: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ transactionId: 1 });

// Virtual for payment details
paymentSchema.virtual('bookingDetails', {
  ref: 'Booking',
  localField: 'booking',
  foreignField: '_id',
  justOne: true,
});

// Static method to get user payment history
paymentSchema.statics.getUserPayments = function (userId) {
  return this.find({ user: userId })
    .populate({
      path: 'booking',
      populate: {
        path: 'ride',
        select: 'source destination departureTime',
      },
    })
    .sort({ createdAt: -1 });
};

// Method to process refund
paymentSchema.methods.processRefund = function (amount, reason) {
  this.refundAmount = amount;
  this.refundReason = reason;
  this.status = 'refunded';
  this.refundedAt = new Date();

  return this.save();
};

module.exports = mongoose.model('Payment', paymentSchema);