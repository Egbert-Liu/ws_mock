const express = require('express');
const cors = require('cors');
const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const DB_DIR = path.join(__dirname, '../data');
const DB_PATH = path.join(DB_DIR, 'testcases.db');

let db;

async function initDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  try {
    const SQL = await initSqlJs({
      locateFile: file => `node_modules/sql.js/dist/${file}`
    });

    if (fs.existsSync(DB_PATH)) {
      const dbBuffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(dbBuffer);
    } else {
      db = new SQL.Database();
    }

    console.log('已连接到 SQLite 数据库');
    createTables();
    saveDb();
  } catch (err) {
    console.error('数据库连接失败:', err.message);
  }
}

function createTables() {
  try {
    db.run(`
      CREATE TABLE IF NOT EXISTS test_cases (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        employee_id TEXT NOT NULL,
        config TEXT NOT NULL,
        templates TEXT NOT NULL,
        variables TEXT NOT NULL,
        response_rules TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS operation_logs (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL,
        type TEXT NOT NULL,
        content TEXT,
        created_at TEXT NOT NULL
      )
    `);
  } catch (err) {
    console.error('创建表失败:', err.message);
  }
}

function saveDb() {
  try {
    const data = db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  } catch (err) {
    console.error('保存数据库失败:', err.message);
  }
}

let caseIdCounter = Date.now();

app.get('/api/cases', (req, res) => {
  const { employeeId } = req.query;
  if (!employeeId) {
    return res.status(400).json({ error: '缺少 employeeId' });
  }

  try {
    const stmt = db.prepare('SELECT * FROM test_cases WHERE employee_id = ? ORDER BY updated_at DESC');
    stmt.bind([employeeId]);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();

    const cases = rows.map(row => ({
      ...row,
      config: JSON.parse(row.config),
      templates: JSON.parse(row.templates),
      variables: JSON.parse(row.variables),
      responseRules: JSON.parse(row.response_rules),
      employeeId: row.employee_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
    res.json(cases);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/cases/:id', (req, res) => {
  const { id } = req.params;

  try {
    const stmt = db.prepare('SELECT * FROM test_cases WHERE id = ?');
    stmt.bind([id]);
    const row = stmt.step() ? stmt.getAsObject() : null;
    stmt.free();

    if (!row) {
      return res.status(404).json({ error: '用例不存在' });
    }

    res.json({
      ...row,
      config: JSON.parse(row.config),
      templates: JSON.parse(row.templates),
      variables: JSON.parse(row.variables),
      responseRules: JSON.parse(row.response_rules),
      employeeId: row.employee_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/cases', (req, res) => {
  const { name, employeeId, config, templates, variables, responseRules } = req.body;
  const id = String(++caseIdCounter);
  const now = new Date().toISOString();

  try {
    const stmt = db.prepare(`
      INSERT INTO test_cases (id, name, employee_id, config, templates, variables, response_rules, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run([
      id,
      name || '新建用例',
      employeeId,
      JSON.stringify(config || {}),
      JSON.stringify(templates || []),
      JSON.stringify(variables || {}),
      JSON.stringify(responseRules || []),
      now,
      now
    ]);
    stmt.free();
    saveDb();

    res.json({
      id,
      name: name || '新建用例',
      employeeId,
      config: config || {},
      templates: templates || [],
      variables: variables || {},
      responseRules: responseRules || [],
      createdAt: now,
      updatedAt: now,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/cases/:id', (req, res) => {
  const { id } = req.params;
  const { name, config, templates, variables, responseRules } = req.body;
  const now = new Date().toISOString();

  try {
    let stmt = db.prepare('SELECT * FROM test_cases WHERE id = ?');
    stmt.bind([id]);
    const exists = stmt.step();
    stmt.free();

    if (!exists) {
      return res.status(404).json({ error: '用例不存在' });
    }

    stmt = db.prepare(`
      UPDATE test_cases SET name = ?, config = ?, templates = ?, variables = ?, response_rules = ?, updated_at = ? WHERE id = ?
    `);
    stmt.run([
      name,
      JSON.stringify(config),
      JSON.stringify(templates),
      JSON.stringify(variables),
      JSON.stringify(responseRules),
      now,
      id
    ]);
    stmt.free();
    saveDb();

    stmt = db.prepare('SELECT * FROM test_cases WHERE id = ?');
    stmt.bind([id]);
    const row = stmt.step() ? stmt.getAsObject() : null;
    stmt.free();

    res.json({
      ...row,
      config: JSON.parse(row.config),
      templates: JSON.parse(row.templates),
      variables: JSON.parse(row.variables),
      responseRules: JSON.parse(row.response_rules),
      employeeId: row.employee_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/cases/:id', (req, res) => {
  const { id } = req.params;

  try {
    let stmt = db.prepare('SELECT * FROM test_cases WHERE id = ?');
    stmt.bind([id]);
    const exists = stmt.step();
    stmt.free();

    if (!exists) {
      return res.status(404).json({ error: '用例不存在' });
    }

    const stmt2 = db.prepare('DELETE FROM test_cases WHERE id = ?');
    stmt2.run([id]);
    stmt2.free();
    saveDb();

    res.json({ message: '删除成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/cases/import', (req, res) => {
  const { employeeId, cases: importCases } = req.body;
  if (!employeeId || !importCases) {
    return res.status(400).json({ error: '参数错误' });
  }

  const imported = [];

  try {
    importCases.forEach((item) => {
      const id = String(++caseIdCounter);
      const now = new Date().toISOString();

      const stmt = db.prepare(`
        INSERT INTO test_cases (id, name, employee_id, config, templates, variables, response_rules, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run([
        id,
        item.name || '新建用例',
        employeeId,
        JSON.stringify(item.config || {}),
        JSON.stringify(item.templates || []),
        JSON.stringify(item.variables || {}),
        JSON.stringify(item.responseRules || []),
        now,
        now
      ]);
      stmt.free();

      imported.push({
        id,
        ...item,
        employeeId,
        createdAt: now,
        updatedAt: now,
      });
    });

    saveDb();
    res.json({ message: `成功导入 ${imported.length} 个用例`, data: imported });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/cases/export', (req, res) => {
  const { employeeId, caseIds = [] } = req.body;
  if (!employeeId) {
    return res.status(400).json({ error: '缺少 employeeId' });
  }

  try {
    let rows = [];
    if (caseIds && caseIds.length > 0) {
      caseIds.forEach(id => {
        const stmt = db.prepare('SELECT * FROM test_cases WHERE employee_id = ? AND id = ?');
        stmt.bind([employeeId, id]);
        if (stmt.step()) {
          rows.push(stmt.getAsObject());
        }
        stmt.free();
      });
    } else {
      const stmt = db.prepare('SELECT * FROM test_cases WHERE employee_id = ?');
      stmt.bind([employeeId]);
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      stmt.free();
    }

    const exportData = rows.map(row => ({
      name: row.name,
      config: JSON.parse(row.config),
      templates: JSON.parse(row.templates),
      variables: JSON.parse(row.variables),
      responseRules: JSON.parse(row.response_rules),
    }));

    res.json({ data: exportData });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/logs', (req, res) => {
  const { employeeId } = req.query;
  if (!employeeId) {
    return res.status(400).json({ error: '缺少 employeeId' });
  }

  try {
    const stmt = db.prepare('SELECT * FROM operation_logs WHERE employee_id = ? ORDER BY created_at DESC LIMIT 50');
    stmt.bind([employeeId]);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();

    const logs = rows.map(row => ({
      ...row,
      employeeId: row.employee_id,
      createdAt: row.created_at,
    }));
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/logs', (req, res) => {
  const { employeeId, type, content } = req.body;
  const id = String(Date.now()) + String(Math.random()).slice(2, 8);
  const now = new Date().toISOString();

  try {
    const stmt = db.prepare(`
      INSERT INTO operation_logs (id, employee_id, type, content, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run([id, employeeId, type, content, now]);
    stmt.free();
    saveDb();

    res.json({ id, employeeId, type, content, createdAt: now });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/logs', (req, res) => {
  const { employeeId } = req.query;
  if (!employeeId) {
    return res.status(400).json({ error: '缺少 employeeId' });
  }

  try {
    const stmt = db.prepare('DELETE FROM operation_logs WHERE employee_id = ?');
    stmt.run([employeeId]);
    stmt.free();
    saveDb();

    res.json({ message: '清除成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: 'running', database: 'SQLite' });
});

initDb().then(() => {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`Backend API running on http://localhost:${PORT}`);
    console.log(`SQLite database path: ${DB_PATH}`);
  });
});
