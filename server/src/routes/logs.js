const express = require('express');
const router = express.Router();
const OperationLog = require('../models/OperationLog');

router.get('/', async (req, res) => {
  try {
    const { employeeId } = req.query;
    if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
    const logs = await OperationLog.find({ employeeId }).sort({ createdAt: -1 }).limit(50);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const log = new OperationLog(req.body);
    const saved = await log.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/', async (req, res) => {
  try {
    const { employeeId } = req.query;
    if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
    await OperationLog.deleteMany({ employeeId });
    res.json({ message: '清除成功' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
