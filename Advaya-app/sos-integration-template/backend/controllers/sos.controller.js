const sosService = require('../services/sos.service');

const emitSosEvent = (req, eventName, payload) => {
  const io = req.app.get('io');
  if (io) {
    io.emit(eventName, payload);
  }
};

const sendSos = async (req, res, next) => {
  try {
    const alert = await sosService.createAlert(req.body);
    emitSosEvent(req, 'sos:created', alert);

    res.status(201).json({
      success: true,
      message: 'SOS alert created',
      alertId: alert._id,
    });
  } catch (error) {
    next(error);
  }
};

const getSosAlerts = async (_req, res, next) => {
  try {
    const alerts = await sosService.listAlerts();
    res.json({ success: true, alerts });
  } catch (error) {
    next(error);
  }
};

const acknowledgeSos = async (req, res, next) => {
  try {
    const alert = await sosService.acknowledgeAlert(req.params.alertId, req.user?.id ?? 'admin');
    emitSosEvent(req, 'sos:updated', alert);
    res.json({ success: true, alert });
  } catch (error) {
    next(error);
  }
};

const resolveSos = async (req, res, next) => {
  try {
    const alert = await sosService.resolveAlert(req.params.alertId, req.user?.id ?? 'admin');
    emitSosEvent(req, 'sos:updated', alert);
    res.json({ success: true, alert });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendSos,
  getSosAlerts,
  acknowledgeSos,
  resolveSos,
};
