const mongoose = require('mongoose');

const liveStreamSettingSchema = new mongoose.Schema(
  {
    autoRecord: {
      type: Boolean,
      default: true
    },
    retentionHours: {
      type: Number,
      default: 24,
      min: 1,
      max: 168 // 1 week max
    },
    recordingCycleHours: {
      type: Number,
      default: 24
    },
    autoPurgeAfter24h: {
      type: Boolean,
      default: true
    },
    recordQuality: {
      type: String,
      enum: ['1080p', '720p', '480p'],
      default: '1080p'
    },
    recordAudio: {
      type: Boolean,
      default: true
    },
    nightVisionEnabled: {
      type: Boolean,
      default: false
    },
    storageUsedMB: {
      type: Number,
      default: 1420
    },
    storageLimitMB: {
      type: Number,
      default: 50000
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('LiveStreamSetting', liveStreamSettingSchema);
