const mongoose = require('mongoose');

const adminConfigSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    default: 'admin_access'
  },
  allowedEmail: {
    type: String,
    default: null,
    trim: true,
    lowercase: true
  },
  lastSeededEnvEmail: {
    type: String,
    default: '',
    trim: true,
    lowercase: true
  },
  updatedBy: {
    type: String,
    default: '',
    trim: true,
    lowercase: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('AdminConfig', adminConfigSchema);
