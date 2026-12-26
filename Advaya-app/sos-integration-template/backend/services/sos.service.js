const SosAlert = require('../models/SosAlert');

const DUPLICATE_WINDOW_MS = 20 * 1000;

const sanitizeMessage = (value) => {
  if (!value) return null;
  return String(value).trim().slice(0, 280);
};

const assertValidPayload = (payload) => {
  const required = ['latitude', 'longitude', 'timestamp', 'userId', 'userName', 'role'];
  for (const key of required) {
    if (payload[key] === undefined || payload[key] === null || payload[key] === '') {
      throw new Error(`Missing required field: ${key}`);
    }
  }

  if (Math.abs(Number(payload.latitude)) > 90 || Math.abs(Number(payload.longitude)) > 180) {
    throw new Error('Invalid coordinates');
  }
};

const createAlert = async (payload) => {
  assertValidPayload(payload);

  const duplicate = await SosAlert.findOne({
    userId: payload.userId,
    status: 'active',
    createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
  }).sort({ createdAt: -1 });

  if (duplicate) {
    return duplicate;
  }

  return await SosAlert.create({
    userId: payload.userId,
    userName: payload.userName,
    role: payload.role,
    vesselId: payload.vesselId ?? null,
    vesselName: payload.vesselName ?? null,
    latitude: Number(payload.latitude),
    longitude: Number(payload.longitude),
    message: sanitizeMessage(payload.message),
    networkStatus: payload.networkStatus ?? null,
    batteryLevel: payload.batteryLevel ?? null,
    source: 'mobile-app',
    priority: 'CRITICAL',
    status: 'active',
  });
};

const acknowledgeAlert = async (alertId, adminId) => {
  return await SosAlert.findByIdAndUpdate(
    alertId,
    {
      status: 'acknowledged',
      acknowledgedBy: adminId,
    },
    { new: true }
  );
};

const resolveAlert = async (alertId, adminId) => {
  return await SosAlert.findByIdAndUpdate(
    alertId,
    {
      status: 'resolved',
      resolvedBy: adminId,
    },
    { new: true }
  );
};

const listAlerts = async () => {
  return await SosAlert.find().sort({ createdAt: -1 }).limit(100);
};

module.exports = {
  createAlert,
  acknowledgeAlert,
  resolveAlert,
  listAlerts,
};
