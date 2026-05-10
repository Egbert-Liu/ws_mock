const mongoose = require('mongoose');

const caseSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, index: true },
  name: { type: String, default: '新建用例' },
  config: {
    url: { type: String, default: 'ws://localhost:8080/ws' },
    timeout: { type: Number, default: 30 },
    heartbeatInterval: { type: Number, default: 30 },
    heartbeatMessage: { type: String, default: '{"type":"ping"}' },
    authMessage: { type: String, default: '' },
  },
  templates: [{
    id: String,
    name: String,
    content: String,
  }],
  variables: { type: mongoose.Schema.Types.Mixed, default: {} },
  responseRules: [{
    id: String,
    eventType: String,
    replyTemplate: String,
    extractions: [{ name: String, path: String }],
  }],
}, { timestamps: true });

module.exports = mongoose.model('TestCase', caseSchema);
