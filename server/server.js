/* ============================================================
   ABNTECH GESTÃO — server/server.js
   Servidor único: serve o frontend (public/) e a API REST
   que grava tudo no banco SQLite (server/data/abntech.db).
   Rodando aqui, qualquer computador/celular na mesma rede
   (ou na internet, se hospedado) acessa os MESMOS dados.
   ============================================================ */
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const uid = () => crypto.randomUUID();
const today = () => new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------
   AUTENTICAÇÃO
   ------------------------------------------------------------ */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Não autenticado.' });
  const session = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token);
  if (!session) return res.status(401).json({ error: 'Sessão expirada. Faça login novamente.' });
  const user = db.prepare('SELECT id, name, role FROM users WHERE id = ?').get(session.user_id);
  if (!user) return res.status(401).json({ error: 'Usuário não encontrado.' });
  req.user = user;
  next();
}

// lista pública de usuários (só id/nome) para popular o seletor de login
app.get('/api/auth/users', (req, res) => {
  const users = db.prepare('SELECT id, name FROM users ORDER BY name').all();
  res.json(users);
});

// cria o primeiro usuário (administrador) — só funciona se ainda não houver ninguém
app.post('/api/auth/setup', (req, res) => {
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (count > 0) return res.status(400).json({ error: 'Já existe um administrador cadastrado.' });
  const { name, pass } = req.body || {};
  if (!name || !pass) return res.status(400).json({ error: 'Informe nome e senha.' });
  const id = uid();
  db.prepare('INSERT INTO users (id, name, pass_hash, role) VALUES (?,?,?,?)')
    .run(id, name.trim(), bcrypt.hashSync(pass, 10), 'admin');
  const token = uid();
  db.prepare('INSERT INTO sessions (token, user_id) VALUES (?,?)').run(token, id);
  res.json({ token, user: { id, name: name.trim(), role: 'admin' } });
});

app.post('/api/auth/login', (req, res) => {
  const { userId, pass } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user || !bcrypt.compareSync(pass || '', user.pass_hash)) {
    return res.status(401).json({ error: 'Senha incorreta.' });
  }
  const token = uid();
  db.prepare('INSERT INTO sessions (token, user_id) VALUES (?,?)').run(token, user.id);
  res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  const header = req.headers.authorization || '';
  const token = header.slice(7);
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// a partir daqui, toda rota /api/* exige login
app.use('/api', requireAuth);

/* ------------------------------------------------------------
   USUÁRIOS
   ------------------------------------------------------------ */
app.get('/api/users', (req, res) => {
  res.json(db.prepare('SELECT id, name, role FROM users ORDER BY name').all());
});

app.post('/api/users', (req, res) => {
  const { name, pass, role } = req.body || {};
  if (!name || !pass) return res.status(400).json({ error: 'Preencha nome e senha.' });
  const id = uid();
  db.prepare('INSERT INTO users (id, name, pass_hash, role) VALUES (?,?,?,?)')
    .run(id, name.trim(), bcrypt.hashSync(pass, 10), role || 'tecnico');
  res.json({ id, name: name.trim(), role: role || 'tecnico' });
});

app.delete('/api/users/:id', (req, res) => {
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (count <= 1) return res.status(400).json({ error: 'Não é possível excluir o único usuário.' });
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ------------------------------------------------------------
   CLIENTES
   ------------------------------------------------------------ */
function findOrCreateClient(name, phone) {
  if (!name) return null;
  const existing = db.prepare('SELECT * FROM clients WHERE LOWER(name) = LOWER(?)').get(name);
  if (existing) {
    if (phone && !existing.phone) db.prepare('UPDATE clients SET phone = ? WHERE id = ?').run(phone, existing.id);
    return existing;
  }
  const id = uid();
  db.prepare('INSERT INTO clients (id, name, phone, birthday, obs) VALUES (?,?,?,?,?)')
    .run(id, name, phone || '', '', '');
  return { id, name, phone: phone || '', birthday: '', obs: '' };
}

app.get('/api/clients', (req, res) => {
  res.json(db.prepare('SELECT * FROM clients ORDER BY name').all());
});

app.post('/api/clients', (req, res) => {
  const { name, phone, birthday, obs } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Informe o nome.' });
  const id = uid();
  db.prepare('INSERT INTO clients (id, name, phone, birthday, obs) VALUES (?,?,?,?,?)')
    .run(id, name.trim(), phone || '', birthday || '', obs || '');
  res.json(db.prepare('SELECT * FROM clients WHERE id = ?').get(id));
});

app.put('/api/clients/:id', (req, res) => {
  const { name, phone, birthday, obs } = req.body || {};
  db.prepare('UPDATE clients SET name=?, phone=?, birthday=?, obs=? WHERE id=?')
    .run(name, phone || '', birthday || '', obs || '', req.params.id);
  res.json(db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id));
});

app.delete('/api/clients/:id', (req, res) => {
  db.prepare('DELETE FROM clients WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ------------------------------------------------------------
   ORDENS DE SERVIÇO
   ------------------------------------------------------------ */
const statusLabel = { wait: 'Aguard. diagnóstico', repair: 'Em reparo', part: 'Aguard. peça', ready: 'Pronto p/ retirada', done: 'Entregue' };

function serializeOS(row) {
  const history = db.prepare('SELECT status, date, note FROM os_history WHERE os_id = ? ORDER BY rowid ASC').all(row.id);
  return {
    id: row.id, number: row.number, date: row.date, client: row.client, phone: row.phone,
    device: row.device, problem: row.problem, value: row.value, tech: row.tech,
    status: row.status, paymentStatus: row.payment_status, history
  };
}

app.get('/api/os', (req, res) => {
  const rows = db.prepare('SELECT * FROM service_orders ORDER BY number DESC').all();
  res.json(rows.map(serializeOS));
});

app.post('/api/os', (req, res) => {
  const { client, phone, device, problem, value, tech, paymentStatus } = req.body || {};
  if (!client || !device) return res.status(400).json({ error: 'Informe cliente e aparelho.' });
  findOrCreateClient(client, phone);
  const id = uid();
  const number = (db.prepare('SELECT MAX(number) AS m FROM service_orders').get().m || 0) + 1;
  const date = today();
  db.prepare(`INSERT INTO service_orders (id, number, date, client, phone, device, problem, value, tech, status, payment_status)
              VALUES (?,?,?,?,?,?,?,?,?,'wait',?)`)
    .run(id, number, date, client, phone || '', device, problem || '', value || 0, tech || '', paymentStatus || 'pendente');
  db.prepare('INSERT INTO os_history (id, os_id, status, date, note) VALUES (?,?,?,?,?)')
    .run(uid(), id, 'wait', date, 'OS criada');
  res.json(serializeOS(db.prepare('SELECT * FROM service_orders WHERE id = ?').get(id)));
});

app.put('/api/os/:id', (req, res) => {
  const current = db.prepare('SELECT * FROM service_orders WHERE id = ?').get(req.params.id);
  if (!current) return res.status(404).json({ error: 'OS não encontrada.' });
  const { client, phone, device, problem, value, tech, paymentStatus, status } = req.body || {};
  if (!client || !device) return res.status(400).json({ error: 'Informe cliente e aparelho.' });
  findOrCreateClient(client, phone);
  const newStatus = status || current.status;
  db.prepare(`UPDATE service_orders SET client=?, phone=?, device=?, problem=?, value=?, tech=?, payment_status=?, status=? WHERE id=?`)
    .run(client, phone || '', device, problem || '', value || 0, tech || '', paymentStatus || 'pendente', newStatus, req.params.id);
  if (newStatus !== current.status) {
    db.prepare('INSERT INTO os_history (id, os_id, status, date, note) VALUES (?,?,?,?,?)')
      .run(uid(), req.params.id, newStatus, today(), `Status alterado para "${statusLabel[newStatus] || newStatus}"`);
  }
  res.json(serializeOS(db.prepare('SELECT * FROM service_orders WHERE id = ?').get(req.params.id)));
});

app.delete('/api/os/:id', (req, res) => {
  db.prepare('DELETE FROM service_orders WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ------------------------------------------------------------
   VENDAS (com itens em transação)
   ------------------------------------------------------------ */
function serializeSale(row) {
  const items = db.prepare('SELECT name, qty, unit_value AS unitValue, total FROM sale_items WHERE sale_id = ? ORDER BY rowid ASC').all(row.id);
  return { id: row.id, date: row.date, client: row.client, discount: row.discount, total: row.total, payment: row.payment, items };
}

app.get('/api/sales', (req, res) => {
  const rows = db.prepare('SELECT * FROM sales ORDER BY date DESC, rowid DESC').all();
  res.json(rows.map(serializeSale));
});

const createSaleTx = db.transaction((payload) => {
  const { client, items, discount, payment } = payload;
  const subtotal = items.reduce((a, it) => a + it.qty * it.unitValue, 0);
  const total = Math.max(0, subtotal - (discount || 0));
  const id = uid();
  const date = today();
  db.prepare('INSERT INTO sales (id, date, client, discount, total, payment) VALUES (?,?,?,?,?,?)')
    .run(id, date, client || '', discount || 0, total, payment || 'Dinheiro');
  items.forEach(it => {
    const itemTotal = it.qty * it.unitValue;
    db.prepare('INSERT INTO sale_items (id, sale_id, name, qty, unit_value, total) VALUES (?,?,?,?,?,?)')
      .run(uid(), id, it.name, it.qty, it.unitValue, itemTotal);
    const stockItem = db.prepare('SELECT * FROM stock WHERE LOWER(name) = LOWER(?)').get(it.name);
    if (stockItem) {
      const newQty = Math.max(0, stockItem.qty - it.qty);
      db.prepare('UPDATE stock SET qty = ? WHERE id = ?').run(newQty, stockItem.id);
    }
  });
  return id;
});

app.post('/api/sales', (req, res) => {
  const { items } = req.body || {};
  if (!items || items.length === 0) return res.status(400).json({ error: 'Adicione ao menos um item à venda.' });
  const id = createSaleTx(req.body);
  res.json(serializeSale(db.prepare('SELECT * FROM sales WHERE id = ?').get(id)));
});

app.delete('/api/sales/:id', (req, res) => {
  db.prepare('DELETE FROM sales WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ------------------------------------------------------------
   ESTOQUE
   ------------------------------------------------------------ */
app.get('/api/stock', (req, res) => {
  res.json(db.prepare('SELECT * FROM stock ORDER BY name').all());
});

app.post('/api/stock', (req, res) => {
  const { name, category, qty, min, cost, price } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Informe o nome do item.' });
  const id = uid();
  db.prepare('INSERT INTO stock (id, name, category, qty, min, cost, price) VALUES (?,?,?,?,?,?,?)')
    .run(id, name.trim(), category || 'Outro', qty || 0, min || 0, cost || 0, price || 0);
  res.json(db.prepare('SELECT * FROM stock WHERE id = ?').get(id));
});

app.put('/api/stock/:id', (req, res) => {
  const { name, category, qty, min, cost, price } = req.body || {};
  db.prepare('UPDATE stock SET name=?, category=?, qty=?, min=?, cost=?, price=? WHERE id=?')
    .run(name, category, qty || 0, min || 0, cost || 0, price || 0, req.params.id);
  res.json(db.prepare('SELECT * FROM stock WHERE id = ?').get(req.params.id));
});

app.delete('/api/stock/:id', (req, res) => {
  db.prepare('DELETE FROM stock WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ------------------------------------------------------------
   FLUXO DE CAIXA (lançamentos manuais)
   ------------------------------------------------------------ */
function serializeCaixa(row){
  return { id: row.id, date: row.date, type: row.type, desc: row.description, value: row.value };
}

app.get('/api/caixa', (req, res) => {
  const rows = db.prepare('SELECT * FROM caixa ORDER BY date DESC, rowid DESC').all();
  res.json(rows.map(serializeCaixa));
});

app.post('/api/caixa', (req, res) => {
  const { type, desc, value } = req.body || {};
  if (!desc || !value || value <= 0) return res.status(400).json({ error: 'Informe a descrição e o valor.' });
  const id = uid();
  db.prepare('INSERT INTO caixa (id, date, type, description, value) VALUES (?,?,?,?,?)')
    .run(id, today(), type === 'saida' ? 'saida' : 'entrada', desc, value);
  res.json(serializeCaixa(db.prepare('SELECT * FROM caixa WHERE id = ?').get(id)));
});

app.delete('/api/caixa/:id', (req, res) => {
  db.prepare('DELETE FROM caixa WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ------------------------------------------------------------
   CONFIGURAÇÕES DA EMPRESA
   ------------------------------------------------------------ */
app.get('/api/config', (req, res) => {
  res.json(db.prepare('SELECT nome, whats, endereco FROM config WHERE id = 1').get());
});

app.put('/api/config', (req, res) => {
  const { nome, whats, endereco } = req.body || {};
  db.prepare('UPDATE config SET nome=?, whats=?, endereco=? WHERE id=1')
    .run(nome || 'ABNTECH Assistência Técnica', whats || '', endereco || '');
  res.json(db.prepare('SELECT nome, whats, endereco FROM config WHERE id = 1').get());
});

/* ------------------------------------------------------------
   BACKUP (exportar / importar tudo / apagar tudo)
   ------------------------------------------------------------ */
app.get('/api/backup/export', (req, res) => {
  const dump = {
    users: db.prepare('SELECT * FROM users').all(),
    clients: db.prepare('SELECT * FROM clients').all(),
    service_orders: db.prepare('SELECT * FROM service_orders').all(),
    os_history: db.prepare('SELECT * FROM os_history').all(),
    sales: db.prepare('SELECT * FROM sales').all(),
    sale_items: db.prepare('SELECT * FROM sale_items').all(),
    stock: db.prepare('SELECT * FROM stock').all(),
    caixa: db.prepare('SELECT * FROM caixa').all(),
    config: db.prepare('SELECT * FROM config').all(),
    exported_at: new Date().toISOString()
  };
  res.json(dump);
});

const importTx = db.transaction((dump) => {
  db.prepare('DELETE FROM os_history').run();
  db.prepare('DELETE FROM sale_items').run();
  db.prepare('DELETE FROM service_orders').run();
  db.prepare('DELETE FROM sales').run();
  db.prepare('DELETE FROM stock').run();
  db.prepare('DELETE FROM caixa').run();
  db.prepare('DELETE FROM clients').run();
  db.prepare('DELETE FROM sessions').run();
  db.prepare('DELETE FROM users').run();

  (dump.users || []).forEach(u => db.prepare('INSERT INTO users (id,name,pass_hash,role,created_at) VALUES (?,?,?,?,?)')
    .run(u.id, u.name, u.pass_hash, u.role, u.created_at));
  (dump.clients || []).forEach(c => db.prepare('INSERT INTO clients (id,name,phone,birthday,obs,created_at) VALUES (?,?,?,?,?,?)')
    .run(c.id, c.name, c.phone, c.birthday, c.obs, c.created_at));
  (dump.service_orders || []).forEach(o => db.prepare(`INSERT INTO service_orders (id,number,date,client,phone,device,problem,value,tech,status,payment_status) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .run(o.id, o.number, o.date, o.client, o.phone, o.device, o.problem, o.value, o.tech, o.status, o.payment_status));
  (dump.os_history || []).forEach(h => db.prepare('INSERT INTO os_history (id,os_id,status,date,note) VALUES (?,?,?,?,?)')
    .run(h.id, h.os_id, h.status, h.date, h.note));
  (dump.sales || []).forEach(s => db.prepare('INSERT INTO sales (id,date,client,discount,total,payment) VALUES (?,?,?,?,?,?)')
    .run(s.id, s.date, s.client, s.discount, s.total, s.payment));
  (dump.sale_items || []).forEach(it => db.prepare('INSERT INTO sale_items (id,sale_id,name,qty,unit_value,total) VALUES (?,?,?,?,?,?)')
    .run(it.id, it.sale_id, it.name, it.qty, it.unit_value, it.total));
  (dump.stock || []).forEach(s => db.prepare('INSERT INTO stock (id,name,category,qty,min,cost,price) VALUES (?,?,?,?,?,?,?)')
    .run(s.id, s.name, s.category, s.qty, s.min, s.cost, s.price));
  (dump.caixa || []).forEach(c => db.prepare('INSERT INTO caixa (id,date,type,description,value) VALUES (?,?,?,?,?)')
    .run(c.id, c.date, c.type, c.description, c.value));
  if (dump.config && dump.config[0]) {
    const c = dump.config[0];
    db.prepare('UPDATE config SET nome=?, whats=?, endereco=? WHERE id=1').run(c.nome, c.whats, c.endereco);
  }
});

app.post('/api/backup/import', (req, res) => {
  try {
    importTx(req.body || {});
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: 'Backup inválido: ' + err.message });
  }
});

app.post('/api/backup/reset', (req, res) => {
  importTx({});
  res.json({ ok: true });
});

/* ------------------------------------------------------------ */
app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));

app.listen(PORT, '0.0.0.0', () => {
  console.log('==================================================');
  console.log(' ABNTECH GESTÃO rodando!');
  console.log(' Neste computador:   http://localhost:' + PORT);
  console.log(' Em outras máquinas: http://<IP-deste-computador>:' + PORT);
  console.log(' (veja o IP com "ipconfig" no Windows ou "ifconfig"/"ip a" no Mac/Linux)');
  console.log('==================================================');
});
