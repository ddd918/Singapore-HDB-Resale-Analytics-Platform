const mysql = require('mysql2/promise');
require('dotenv').config();

function getPool() {
  const {
    DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
  } = process.env;

  return mysql.createPool({
    host: DB_HOST,
    port: Number(DB_PORT || 3306),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: true
  });
}

module.exports = { getPool };
