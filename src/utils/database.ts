// SQLite Database using sql.js
import type { Database as SqlJsDatabase } from 'sql.js';
import { TestCase, LogEntry } from '@/types';

const DB_NAME = 'ws_simulator.db';

let db: SqlJsDatabase | null = null;
let dbReady: Promise<void> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SqlJsStatic = any;

// Initialize sql.js
async function loadSqlJs(): Promise<SqlJsStatic> {
  // sql.js uses named exports
  const sqlJsModule = await import('sql.js');
  const initSqlJs = sqlJsModule.default || sqlJsModule;
  
  // Load WASM binary manually to ensure correct MIME type
  const wasmResponse = await fetch('/sql-wasm.wasm');
  const wasmBinary = await wasmResponse.arrayBuffer();
  
  return initSqlJs({
    wasmBinary: new Uint8Array(wasmBinary)
  });
}

// Get the database file from IndexedDB
async function getDBFile(): Promise<Uint8Array | null> {
  return new Promise((resolve) => {
    const request = indexedDB.open('sqljs_db', 1);
    request.onerror = () => resolve(null);
    
    request.onupgradeneeded = (event) => {
      const idb = (event.target as IDBOpenDBRequest).result;
      if (!idb.objectStoreNames.contains('db_files')) {
        idb.createObjectStore('db_files');
      }
    };
    
    request.onsuccess = () => {
      const idb = request.result;
      const tx = idb.transaction('db_files', 'readonly');
      const store = tx.objectStore('db_files');
      const getReq = store.get(DB_NAME);
      
      getReq.onsuccess = () => resolve(getReq.result || null);
      getReq.onerror = () => resolve(null);
    };
  });
}

// Save the database file to IndexedDB
async function saveDBFile(data: Uint8Array): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('sqljs_db', 1);
    request.onerror = () => reject();
    
    request.onupgradeneeded = (event) => {
      const idb = (event.target as IDBOpenDBRequest).result;
      if (!idb.objectStoreNames.contains('db_files')) {
        idb.createObjectStore('db_files');
      }
    };
    
    request.onsuccess = () => {
      const idb = request.result;
      const tx = idb.transaction('db_files', 'readwrite');
      const store = tx.objectStore('db_files');
      store.put(data, DB_NAME);
      
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject();
    };
  });
}

// Auto-save the database periodically
function startAutoSave(): void {
  setInterval(async () => {
    if (db) {
      try {
        const data = db.export();
        await saveDBFile(data);
      } catch (e) {
        console.error('Auto-save failed:', e);
      }
    }
  }, 30000); // Save every 30 seconds
}

// Initialize the database
export async function initDatabase(): Promise<void> {
  if (dbReady) return dbReady;
  
  dbReady = (async () => {
    const SQL = await loadSqlJs();
    
    // Try to load existing database
    const existingData = await getDBFile();
    
    if (existingData) {
      db = new SQL.Database(existingData);
    } else {
      db = new SQL.Database();
    }
    
    // Create tables if they don't exist
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id TEXT UNIQUE NOT NULL,
        login_time TEXT NOT NULL,
        created_at TEXT NOT NULL
      )
    `);
    
    db.run(`
      CREATE TABLE IF NOT EXISTS test_cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        description TEXT DEFAULT '',
        config TEXT DEFAULT '{}',
        message_template TEXT DEFAULT '{}',
        response_rules TEXT DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);
    
    db.run(`
      CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        direction TEXT NOT NULL,
        type TEXT NOT NULL,
        content TEXT DEFAULT '{}',
        raw TEXT DEFAULT '',
        timestamp TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);
    
    db.run(`
      CREATE TABLE IF NOT EXISTS active_cases (
        user_id INTEGER PRIMARY KEY,
        case_id INTEGER,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (case_id) REFERENCES test_cases(id)
      )
    `);
    
    db.run(`
      CREATE TABLE IF NOT EXISTS response_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        rules TEXT DEFAULT '[]',
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);
    
    // Save initial state
    const data = db.export();
    await saveDBFile(data);
    
    startAutoSave();
    console.log('SQLite database initialized');
  })();
  
  return dbReady;
}

export function getDatabase(): SqlJsDatabase | null {
  return db;
}

// Helper to execute query and get results
function query<T>(sql: string, params: unknown[] = []): T[] {
  if (!db) return [];
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const results: T[] = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject() as T);
    }
    stmt.free();
    return results;
  } catch (e) {
    console.error('Query error:', e);
    return [];
  }
}

// Helper to execute statement
function execute(sql: string, params: unknown[] = []): void {
  if (!db) return;
  try {
    db.run(sql, params);
  } catch (e) {
    console.error('Execute error:', e);
  }
}

// User operations
export async function ensureUser(employeeId: string): Promise<number> {
  const existing = query<{ id: number }>(
    'SELECT id FROM users WHERE employee_id = ?',
    [employeeId]
  );
  
  if (existing.length > 0) {
    return existing[0].id;
  }
  
  const now = new Date().toISOString();
  execute(
    'INSERT INTO users (employee_id, login_time, created_at) VALUES (?, ?, ?)',
    [employeeId, now, now]
  );
  
  const result = query<{ id: number }>(
    'SELECT last_insert_rowid() as id'
  );
  
  await saveDB();
  return result[0]?.id || 1;
}

export async function getUserId(employeeId: string): Promise<number | null> {
  const result = query<{ id: number }>(
    'SELECT id FROM users WHERE employee_id = ?',
    [employeeId]
  );
  return result[0]?.id || null;
}

// Case operations
export async function loadCases(employeeId: string): Promise<TestCase[]> {
  const userId = await getUserId(employeeId);
  if (!userId) return [];
  
  const cases = query<{
    id: number;
    name: string;
    description: string;
    config: string;
    message_template: string;
    response_rules: string;
    created_at: string;
    updated_at: string;
  }>(
    'SELECT * FROM test_cases WHERE user_id = ? ORDER BY updated_at DESC',
    [userId]
  );
  
  return cases.map(tc => ({
    id: `case_${tc.id}`,
    name: tc.name,
    description: tc.description || '',
    createdAt: tc.created_at,
    updatedAt: tc.updated_at,
    config: JSON.parse(tc.config || '{}'),
    messageTemplate: JSON.parse(tc.message_template || '{}'),
    responseRules: JSON.parse(tc.response_rules || '[]'),
  }));
}

export async function saveCase(employeeId: string, testCase: TestCase): Promise<void> {
  const userId = await ensureUser(employeeId);
  
  const existingId = parseInt(testCase.id.replace('case_', ''));
  const now = new Date().toISOString();
  
  const existing = query<{ id: number }>(
    'SELECT id FROM test_cases WHERE id = ?',
    [existingId]
  );
  
  if (existing.length > 0) {
    execute(
      `UPDATE test_cases SET name = ?, description = ?, config = ?, 
       message_template = ?, response_rules = ?, updated_at = ? WHERE id = ?`,
      [
        testCase.name,
        testCase.description || '',
        JSON.stringify(testCase.config),
        JSON.stringify(testCase.messageTemplate),
        JSON.stringify(testCase.responseRules),
        now,
        existingId
      ]
    );
  } else {
    execute(
      `INSERT INTO test_cases (user_id, name, description, config, 
       message_template, response_rules, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        testCase.name,
        testCase.description || '',
        JSON.stringify(testCase.config),
        JSON.stringify(testCase.messageTemplate),
        JSON.stringify(testCase.responseRules),
        testCase.createdAt || now,
        now
      ]
    );
  }
  
  await saveDB();
}

export async function deleteCase(employeeId: string, caseId: string): Promise<void> {
  const numericId = parseInt(caseId.replace('case_', ''));
  
  execute('DELETE FROM test_cases WHERE id = ?', [numericId]);
  execute('DELETE FROM active_cases WHERE case_id = ?', [numericId]);
  
  await saveDB();
}

export async function setActiveCase(employeeId: string, caseId: string | null): Promise<void> {
  const userId = await getUserId(employeeId);
  if (!userId) return;
  
  execute('DELETE FROM active_cases WHERE user_id = ?', [userId]);
  
  if (caseId) {
    const numericCaseId = parseInt(caseId.replace('case_', ''));
    execute(
      'INSERT INTO active_cases (user_id, case_id) VALUES (?, ?)',
      [userId, numericCaseId]
    );
  }
  
  await saveDB();
}

export async function getActiveCaseId(employeeId: string): Promise<string | null> {
  const userId = await getUserId(employeeId);
  if (!userId) return null;
  
  const result = query<{ case_id: number }>(
    'SELECT case_id FROM active_cases WHERE user_id = ?',
    [userId]
  );
  
  return result[0] ? `case_${result[0].case_id}` : null;
}

// Response Rules operations (standalone, not tied to test cases)
export async function loadResponseRules(employeeId: string): Promise<unknown[]> {
  const userId = await getUserId(employeeId);
  if (!userId) return [];
  
  const result = query<{ rules: string }>(
    'SELECT rules FROM response_rules WHERE user_id = ?',
    [userId]
  );
  
  if (result.length > 0) {
    return JSON.parse(result[0].rules || '[]');
  }
  return [];
}

export async function saveResponseRules(employeeId: string, rules: unknown[]): Promise<void> {
  const userId = await ensureUser(employeeId);
  const now = new Date().toISOString();
  
  const existing = query<{ id: number }>(
    'SELECT id FROM response_rules WHERE user_id = ?',
    [userId]
  );
  
  if (existing.length > 0) {
    execute(
      'UPDATE response_rules SET rules = ?, updated_at = ? WHERE user_id = ?',
      [JSON.stringify(rules), now, userId]
    );
  } else {
    execute(
      'INSERT INTO response_rules (user_id, rules, updated_at) VALUES (?, ?, ?)',
      [userId, JSON.stringify(rules), now]
    );
  }
  
  await saveDB();
}

// Log operations
const MAX_LOGS = 1000;

export async function loadLogs(employeeId: string): Promise<LogEntry[]> {
  const userId = await getUserId(employeeId);
  if (!userId) return [];
  
  const logs = query<{
    id: number;
    direction: string;
    type: string;
    content: string;
    raw: string;
    timestamp: string;
  }>(
    'SELECT * FROM logs WHERE user_id = ? ORDER BY timestamp ASC LIMIT ?',
    [userId, MAX_LOGS]
  );
  
  return logs.map(log => ({
    id: `log_${log.id}`,
    direction: log.direction as 'send' | 'receive',
    type: log.type as 'message' | 'heartbeat' | 'error' | 'system',
    content: JSON.parse(log.content || '{}'),
    raw: log.raw,
    timestamp: log.timestamp,
  }));
}

export async function addLog(employeeId: string, entry: Omit<LogEntry, 'id' | 'timestamp'>): Promise<LogEntry> {
  const userId = await getUserId(employeeId);
  const timestamp = new Date().toISOString();
  
  if (!userId) {
    return { ...entry, id: `log_${Date.now()}`, timestamp };
  }
  
  execute(
    `INSERT INTO logs (user_id, direction, type, content, raw, timestamp) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      userId,
      entry.direction,
      entry.type,
      JSON.stringify(entry.content),
      entry.raw,
      timestamp
    ]
  );
  
  // Cleanup old logs periodically
  const count = query<{ cnt: number }>('SELECT COUNT(*) as cnt FROM logs WHERE user_id = ?', [userId]);
  if (count[0]?.cnt > MAX_LOGS * 2) {
    execute(
      `DELETE FROM logs WHERE user_id = ? AND id NOT IN (
        SELECT id FROM logs WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?
      )`,
      [userId, userId, MAX_LOGS]
    );
  }
  
  await saveDB();
  
  const result = query<{ id: number }>('SELECT last_insert_rowid() as id');
  return {
    ...entry,
    id: `log_${result[0]?.id || Date.now()}`,
    timestamp,
  };
}

export async function clearLogs(employeeId: string): Promise<void> {
  const userId = await getUserId(employeeId);
  if (!userId) return;
  
  execute('DELETE FROM logs WHERE user_id = ?', [userId]);
  await saveDB();
}

export async function exportLogs(employeeId: string): Promise<string> {
  const logs = await loadLogs(employeeId);
  return JSON.stringify(logs, null, 2);
}

// Save database to IndexedDB
async function saveDB(): Promise<void> {
  if (!db) return;
  try {
    const data = db.export();
    await saveDBFile(data);
  } catch (e) {
    console.error('Failed to save database:', e);
  }
}

// Export save function for manual saves
export { saveDB };
