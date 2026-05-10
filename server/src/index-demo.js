const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

let cases = [];
let logs = [];
let caseIdCounter = 1;

app.get('/api/cases', (req, res) => {
  const { employeeId } = req.query;
  if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
  const userCases = cases.filter(c => c.employeeId === employeeId);
  res.json(userCases);
});

app.get('/api/cases/:id', (req, res) => {
  const tc = cases.find(c => c._id === req.params.id);
  if (!tc) return res.status(404).json({ message: '用例不存在' });
  res.json(tc);
});

app.post('/api/cases', (req, res) => {
  const tc = { ...req.body, _id: String(caseIdCounter++), createdAt: new Date(), updatedAt: new Date() };
  cases.push(tc);
  res.status(201).json(tc);
});

app.put('/api/cases/:id', (req, res) => {
  const idx = cases.findIndex(c => c._id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: '用例不存在' });
  cases[idx] = { ...cases[idx], ...req.body, updatedAt: new Date() };
  res.json(cases[idx]);
});

app.delete('/api/cases/:id', (req, res) => {
  const idx = cases.findIndex(c => c._id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: '用例不存在' });
  cases.splice(idx, 1);
  res.json({ message: '删除成功' });
});

app.get('/api/logs', (req, res) => {
  const { employeeId } = req.query;
  if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
  const userLogs = logs.filter(l => l.employeeId === employeeId);
  res.json(userLogs);
});

app.post('/api/logs', (req, res) => {
  const log = { ...req.body, createdAt: new Date() };
  logs.push(log);
  res.status(201).json(log);
});

app.delete('/api/logs', (req, res) => {
  const { employeeId } = req.query;
  if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
  logs = logs.filter(l => l.employeeId !== employeeId);
  res.json({ message: '清除成功' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.listen(PORT, () => {
  console.log(`后端API服务已启动: http://localhost:${PORT}`);
});
