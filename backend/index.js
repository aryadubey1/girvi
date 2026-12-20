const express = require('express');
const cors = require('cors');
const session = require('express-session');
const { prodPool } = require('./db');
const customerRoutes = require('./customerRoutes');
const loanRoutes = require('./loanRoutes');
const paymentRoutes = require('./paymentRoutes');
const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const pdfRoutes = require('./pdfRoutes');
const requireAuth = require('./requireAuth');
const uploadsRoutes = require('./uploadsRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    httpOnly: true,
  },
}));

// Public demo (girvi.aryadubey.tech): no login screen. Every visitor is signed in to the
// demo data automatically. Only set DEMO_AUTOLOGIN on the demo server, never on the shop's.
if (process.env.DEMO_AUTOLOGIN === '1') {
  app.use((req, res, next) => {
    if (!req.session.authenticated) {
      req.session.authenticated = true;
      req.session.userId = 0;
      req.session.username = 'demo';
      req.session.dbTarget = 'sandbox';
    }
    if (req.path === '/api/change-password' || req.path === '/api/logout') {
      return res.status(403).json({ error: 'Not available in the demo' });
    }
    next();
  });
}

// Customer/jewellery photos: only for a logged-in account, and only photos that
// belong to that account's data (prod or sandbox).
app.use('/uploads', requireAuth, uploadsRoutes);

app.use('/api', authRoutes);
app.use('/api', requireAuth, customerRoutes);
app.use('/api', requireAuth, loanRoutes);
app.use('/api', requireAuth, paymentRoutes);
app.use('/api', requireAuth, dashboardRoutes);
app.use('/api', requireAuth, pdfRoutes);

app.get('/', (req, res) => {
  res.send('Girvi app backend is running');
});

app.get('/test-db', async (req, res) => {
  try {
    const result = await prodPool.query('SELECT NOW()');
    res.send(`Database connected. Server time: ${result.rows[0].now}`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Database connection failed');
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});