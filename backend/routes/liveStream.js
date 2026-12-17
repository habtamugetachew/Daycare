const express = require('express');
const router = express.Router();
const {
  getLiveStreamRooms,
  updateCameraSettings,
  getLiveStreamSettings,
  updateLiveStreamSettings,
  getStreamHistory,
  saveStreamHistory,
  deleteStreamHistory
} = require('../controllers/liveStreamController');
const { protect } = require('../middleware/auth');

// All live stream routes require an authenticated session
router.use(protect);

// GET /api/live-stream/rooms - Returns rooms filtered strictly by user role
router.get('/rooms', getLiveStreamRooms);

// PUT /api/live-stream/rooms/:id/settings - Update camera privacy or angle
router.put('/rooms/:id/settings', updateCameraSettings);

// Settings routes: 24h retention, auto-record, auto-purge
router.get('/settings', getLiveStreamSettings);
router.put('/settings', updateLiveStreamSettings);

// History routes: 24h recordings archive
router.get('/history', getStreamHistory);
router.post('/history', saveStreamHistory);
router.delete('/history/:id', deleteStreamHistory);

module.exports = router;
