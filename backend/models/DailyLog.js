const mongoose = require('mongoose');

const DutyStatusEventSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['OFF_DUTY', 'SLEEPER', 'DRIVING', 'ON_DUTY_ND'],
    required: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  locationName: {
    type: String,
    default: ''
  },
  remarkText: {
    type: String,
    default: ''
  }
});

const DailyLogSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true
    },
    logDate: {
      type: Date,
      required: true
    },
    totalMilesDriven: {
      type: Number,
      default: 0
    },
    shippingDocumentNumber: {
      type: String,
      default: ''
    },
    dutyStatusEvents: [DutyStatusEventSchema],
    recap: {
      hoursWorkedToday: { type: Number, default: 0 },
      hoursWorkedLast7Days: { type: Number, default: 0 }, // For 70h/8d rule, previous 7 days sum
      totalHoursLast8Days: { type: Number, default: 0 },  // sum of previous 7 days + today
      hoursAvailableTomorrow: { type: Number, default: 0 } // 70 - totalHoursLast7Days (excluding the oldest day that drops)
    }
  },
  {
    timestamps: true
  }
);

// Create compound index for sorting daily logs of a trip
DailyLogSchema.index({ tripId: 1, logDate: 1 });

module.exports = mongoose.model('DailyLog', DailyLogSchema);
