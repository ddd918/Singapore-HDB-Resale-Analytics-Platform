const express = require('express');
const path = require('path');
require('dotenv').config();

const { getPool } = require('./db');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use('/public', express.static(path.join(__dirname, '..', 'public')));

// Attach pool to req for routes
const pool = getPool();
app.use((req, res, next) => {
  req.db = pool;
  next();
});

app.use('/', require('./routes/home'));
app.use('/towns', require('./routes/towns'));
app.use('/buildings', require('./routes/buildings'));
app.use('/transactions', require('./routes/transactions'));
app.use('/queries', require('./routes/queries'));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Server error: ' + (err.message || 'unknown'));
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Web app running on http://localhost:${port}`);
});
