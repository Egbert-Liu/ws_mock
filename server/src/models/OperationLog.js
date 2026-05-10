const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, index: true },
  messages: [{
    type: { type: String, enum: ['sent', 'received', 'heartbeat', 'system', 'error'] },
    direction: { type: String, enum: ['send', 'recv', 'system'] },
    content: String,
    timestamp: Number,
  }],
}, { timestamps: true });

module.exports = mongoose.model('OperationLog', logSchema);
