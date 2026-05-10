const express = require('express');
const router = express.Router();
const TestCase = require('../models/TestCase');

router.get('/', async (req, res) => {
  try {
    const { employeeId } = req.query;
    if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
    const cases = await TestCase.find({ employeeId }).sort({ updatedAt: -1 });
    res.json(cases);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const tc = await TestCase.findById(req.params.id);
    if (!tc) return res.status(404).json({ message: '用例不存在' });
    res.json(tc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const tc = new TestCase(req.body);
    const saved = await tc.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const updated = await TestCase.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ message: '用例不存在' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await TestCase.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: '用例不存在' });
    res.json({ message: '删除成功' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
