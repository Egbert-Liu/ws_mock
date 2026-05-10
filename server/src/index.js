const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const DB_DIR = path.join(__dirname, '../data');
const CASES_FILE = path.join(DB_DIR, 'cases.json');
const LOGS_FILE = path.join(DB_DIR, 'logs.json');

function initDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(CASES_FILE)) {
    fs.writeFileSync(CASES_FILE, '[]');
  }
  if (!fs.existsSync(LOGS_FILE)) {
    fs.writeFileSync(LOGS_FILE, '[]');
  }
}

function readCases() {
  try {
    return JSON.parse(fs.readFileSync(CASES_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeCases(data) {
  fs.writeFileSync(CASES_FILE, JSON.stringify(data, null, 2));
}

function readLogs() {
  try {
    return JSON.parse(fs.readFileSync(LOGS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeLogs(data) {
  fs.writeFileSync(LOGS_FILE, JSON.stringify(data, null, 2));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

let caseIdCounter = Date.now();

app.get('/api/cases', (req, res) => {
  const { employeeId } = req.query;
  if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
  const cases = readCases().filter(c => c.employeeId === employeeId);
  res.json(cases.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)));
});

app.get('/api/cases/:id', (req, res) => {
  const tc = readCases().find(c => c.id === req.params.id);
  if (!tc) return res.status(404).json({ message: '用例不存在' });
  res.json(tc);
});

app.post('/api/cases', (req, res) => {
  const cases = readCases();
  const tc = {
    ...req.body,
    id: String(++caseIdCounter),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  cases.push(tc);
  writeCases(cases);
  res.status(201).json(tc);
});

app.put('/api/cases/:id', (req, res) => {
  const cases = readCases();
  const idx = cases.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: '用例不存在' });
  cases[idx] = { ...cases[idx], ...req.body, updatedAt: new Date().toISOString() };
  writeCases(cases);
  res.json(cases[idx]);
});

app.delete('/api/cases/:id', (req, res) => {
  const cases = readCases();
  const idx = cases.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: '用例不存在' });
  cases.splice(idx, 1);
  writeCases(cases);
  res.json({ message: '删除成功' });
});

app.post('/api/cases/import', (req, res) => {
  const { employeeId, cases: importCases } = req.body;
  if (!employeeId || !importCases || !Array.isArray(importCases)) {
    return res.status(400).json({ message: '参数错误' });
  }
  
  const cases = readCases();
  const imported = [];
  
  for (const item of importCases) {
    const tc = {
      ...item,
      employeeId,
      id: String(++caseIdCounter),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    cases.push(tc);
    imported.push(tc);
  }
  
  writeCases(cases);
  res.json({ message: `成功导入 ${imported.length} 个用例`, data: imported });
});

app.post('/api/cases/export', (req, res) => {
  const { employeeId, caseIds } = req.body;
  if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
  
  let cases = readCases().filter(c => c.employeeId === employeeId);
  
  if (caseIds && Array.isArray(caseIds) && caseIds.length > 0) {
    cases = cases.filter(c => caseIds.includes(c.id));
  }
  
  const exportData = cases.map(c => {
    const data = { ...c };
    delete data.id;
    delete data.createdAt;
    delete data.updatedAt;
    return data;
  });
  
  res.json({ data: exportData });
});

app.get('/api/logs', (req, res) => {
  const { employeeId } = req.query;
  if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
  const logs = readLogs().filter(l => l.employeeId === employeeId);
  res.json(logs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 50));
});

app.post('/api/logs', (req, res) => {
  const logs = readLogs();
  const log = {
    ...req.body,
    id: generateId(),
    createdAt: new Date().toISOString()
  };
  logs.push(log);
  writeLogs(logs);
  res.status(201).json(log);
});

app.delete('/api/logs', (req, res) => {
  const { employeeId } = req.query;
  if (!employeeId) return res.status(400).json({ message: '缺少 employeeId' });
  const logs = readLogs().filter(l => l.employeeId !== employeeId);
  writeLogs(logs);
  res.json({ message: '清除成功' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

initDb();
app.listen(PORT, () => {
  console.log(`后端API服务已启动: http://localhost:${PORT}`);
});
