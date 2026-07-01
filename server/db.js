/* ============================================================
   ABNTECH GESTÃO — server/db.js
   Conexão com o banco de dados SQLite e criação do schema.
   O arquivo do banco fica em server/data/abntech.db (criado
   automaticamente na primeira execução).
   ============================================================ */
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'abntech.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  pass_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'tecnico',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  birthday TEXT DEFAULT '',
  obs TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS service_orders (
  id TEXT PRIMARY KEY,
  number INTEGER NOT NULL,
  date TEXT NOT NULL,
  client TEXT NOT NULL,
  phone TEXT DEFAULT '',
  device TEXT NOT NULL,
  problem TEXT DEFAULT '',
  value REAL DEFAULT 0,
  tech TEXT DEFAULT '',
  status TEXT DEFAULT 'wait',
  payment_status TEXT DEFAULT 'pendente'
);

CREATE TABLE IF NOT EXISTS os_history (
  id TEXT PRIMARY KEY,
  os_id TEXT NOT NULL,
  status TEXT,
  date TEXT,
  note TEXT,
  FOREIGN KEY(os_id) REFERENCES service_orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  client TEXT DEFAULT '',
  discount REAL DEFAULT 0,
  total REAL DEFAULT 0,
  payment TEXT DEFAULT 'Dinheiro'
);

CREATE TABLE IF NOT EXISTS sale_items (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL,
  name TEXT NOT NULL,
  qty INTEGER DEFAULT 1,
  unit_value REAL DEFAULT 0,
  total REAL DEFAULT 0,
  FOREIGN KEY(sale_id) REFERENCES sales(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS stock (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'Outro',
  qty INTEGER DEFAULT 0,
  min INTEGER DEFAULT 0,
  cost REAL DEFAULT 0,
  price REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS caixa (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  value REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  nome TEXT DEFAULT 'ABNTECH Assistência Técnica',
  whats TEXT DEFAULT '',
  endereco TEXT DEFAULT ''
);
`);

// garante que exista sempre uma linha de configuração
const cfgExists = db.prepare('SELECT id FROM config WHERE id = 1').get();
if (!cfgExists) {
  db.prepare(`INSERT INTO config (id, nome, whats, endereco) VALUES (1, 'ABNTECH Assistência Técnica', '', '')`).run();
}

module.exports = db;
