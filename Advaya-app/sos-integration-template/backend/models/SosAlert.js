const mongoose = require('mongoose');

const SosAlertSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true },
    role: { type: String, required: true },
    vesselId: { type: String, default: null },
    vesselName: { type: String, default: null },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    message: { type: String, default: null },
    source: { type: String, enum: ['mobile-app'], default: 'mobile-app' },
    priority: { type: String, enum: ['CRITICAL'], default: 'CRITICAL' },
    status: { type: String, enum: ['active', 'acknowledged', 'resolved'], default: 'active' },
    networkStatus: { type: String, default: null },
    batteryLevel: { type: Number, default: null },
    acknowledgedBy: { type: String, default: null },
    resolvedBy: { type: String, default: null },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('SosAlert', SosAlertSchema);
