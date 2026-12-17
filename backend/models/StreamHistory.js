const mongoose = require('mongoose');

const streamHistorySchema = new mongoose.Schema(
  {
    classroom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Classroom',
      required: true
    },
    roomName: {
      type: String,
      required: true,
      trim: true
    },
    title: {
      type: String,
      default: 'Daily Stream Recording',
      trim: true
    },
    videoUrl: {
      type: String,
      default: '/assets/sample-stream.mp4'
    },
    thumbnailUrl: {
      type: String,
      default: ''
    },
    durationMinutes: {
      type: Number,
      default: 60
    },
    fileSize: {
      type: String,
      default: '850 MB'
    },
    resolution: {
      type: String,
      default: '1080p HD'
    },
    recordedAt: {
      type: Date,
      default: Date.now
    },
    retentionHours: {
      type: Number,
      default: 24
    },
    // Auto-expires 24 hours after recordedAt by default
    expiresAt: {
      type: Date,
      default: function () {
        return new Date(Date.now() + 24 * 60 * 60 * 1000);
      },
      index: { expires: 0 } // MongoDB TTL index to auto-remove after expiration
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    status: {
      type: String,
      enum: ['saved', 'archived', 'expired'],
      default: 'saved'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('StreamHistory', streamHistorySchema);
