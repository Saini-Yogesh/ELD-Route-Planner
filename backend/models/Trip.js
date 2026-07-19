const mongoose = require('mongoose');

const TripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    startLocationName: {
      type: String,
      required: [true, 'Start location is required']
    },
    pickupLocationName: {
      type: String,
      required: [true, 'Pickup location is required']
    },
    dropoffLocationName: {
      type: String,
      required: [true, 'Drop-off location is required']
    },
    startCycleUsedHrs: {
      type: Number,
      required: true,
      min: 0,
      max: 70,
      default: 0
    },
    totalDistanceMiles: {
      type: Number,
      default: 0
    },
    totalDurationHrs: {
      type: Number,
      default: 0
    },
    routeCoordinates: {
       type: Array, // Array of [longitude, latitude] coordinates representing the route path
       default: []
     },
     stops: {
       type: Array, // Array of stop marker details [{ type, name, coordinates, time }]
       default: []
     },
     finalClocks: {

      remainingDrivingHrs: { type: Number, default: 11 },
      remainingDutyWindowHrs: { type: Number, default: 14 },
      remainingCycleHrs: { type: Number, default: 70 }
    }

  },
  {
    timestamps: true
  }
);

// Create compound index for querying trips by user
TripSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Trip', TripSchema);
