const express = require('express');
const controller = require('../controllers/sos.controller');

const router = express.Router();

// Replace these placeholders with your existing auth middleware.
const requireAppAuth = (_req, _res, next) => next();
const requireAdminAuth = (_req, _res, next) => next();

router.post('/send', requireAppAuth, controller.sendSos);
router.get('/list', requireAdminAuth, controller.getSosAlerts);
router.patch('/:alertId/acknowledge', requireAdminAuth, controller.acknowledgeSos);
router.patch('/:alertId/resolve', requireAdminAuth, controller.resolveSos);

module.exports = router;
