const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;
if (process.env.NODE_ENV === 'production' && (!ADMIN_USERNAME || !ADMIN_PASSWORD || !SESSION_SECRET || ADMIN_PASSWORD.length < 12 || SESSION_SECRET.length < 32)) {
  throw new Error('Set ADMIN_USERNAME, a 12+ character ADMIN_PASSWORD, and a 32+ character SESSION_SECRET before production.');
}
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, 'exambook.sqlite'));
db.pragma('journal_mode = WAL');
db.exec(`CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  address TEXT NOT NULL,
  items TEXT NOT NULL,
  social_platform TEXT,
  social_username TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'New'
)`);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '30kb' }));
app.use(express.urlencoded({ extended: false, limit: '30kb' }));
app.use(session({
  name: 'exambook.sid',
  secret: SESSION_SECRET || 'development-only-secret-change-this',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 2 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));

const books = [
  { id: 1, title: 'SSC Maths Practice Book', category: 'SSC', price: 199, description: 'Practice questions for SSC preparation.' },
  { id: 2, title: 'Railway Reasoning Guide', category: 'Railway', price: 179, description: 'Reasoning practice for Railway exams.' },
  { id: 3, title: 'General Science Notes', category: 'Railway', price: 149, description: 'Quick revision notes and practice.' },
  { id: 4, title: 'SSC General Awareness', category: 'SSC', price: 189, description: 'General awareness practice material.' }
];
app.get('/api/books', (_req, res) => res.json(books));
app.post('/api/orders', (req, res) => {
  const { name, mobile, address, items, socialPlatform, socialUsername, consent } = req.body || {};
  if (!name || !mobile || !address || !Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Please enter name, mobile, address and choose at least one book.' });
  if (!consent) return res.status(400).json({ error: 'Please confirm that you agree to share the details needed for this order.' });
  if (String(name).length > 100 || String(mobile).length > 20 || String(address).length > 500) return res.status(400).json({ error: 'Please check the length of your details.' });
  const safeItems = items.map(x => ({ id: Number(x.id), quantity: Math.max(1, Math.min(10, Number(x.quantity) || 1)) })).filter(x => books.some(b => b.id === x.id));
  if (!safeItems.length) return res.status(400).json({ error: 'No valid books selected.' });
  const platform = ['Instagram', 'Facebook'].includes(socialPlatform) ? socialPlatform : null;
  const username = platform && socialUsername ? String(socialUsername).replace(/^@/, '').slice(0, 80) : null;
  const info = db.prepare('INSERT INTO orders (customer_name,mobile,address,items,social_platform,social_username) VALUES (?,?,?,?,?,?)')
    .run(String(name).trim(), String(mobile).trim(), String(address).trim(), JSON.stringify(safeItems), platform, username);
  res.json({ ok: true, orderId: info.lastInsertRowid, message: 'Your demo order has been recorded.' });
});
function requireAdmin(req, res, next) { if (req.session && req.session.admin) return next(); return res.status(401).json({ error: 'Please sign in as admin.' }); }
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD || username !== ADMIN_USERNAME || !bcrypt.compareSync(String(password || ''), bcrypt.hashSync(ADMIN_PASSWORD, 1))) {
    // Constant-time-ish comparison is not a substitute for a production identity provider.
    return res.status(401).json({ error: 'Incorrect admin username or password. Set admin environment variables on the host.' });
  }
  req.session.admin = true;
  res.json({ ok: true });
});
app.post('/api/admin/logout', requireAdmin, (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 300').all();
  res.json(rows.map(r => ({ ...r, items: JSON.parse(r.items) })));
});
app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const allowed = ['New', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: 'Invalid status.' });
  const result = db.prepare('UPDATE orders SET status=? WHERE id=?').run(req.body.status, Number(req.params.id));
  res.json({ ok: result.changes > 0 });
});
app.listen(PORT, () => console.log(`EXAMBOOK running on port ${PORT}`));
