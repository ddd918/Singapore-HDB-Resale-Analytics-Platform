const fs = require('fs');
const path = require('path');
require('dotenv').config();
const mysql = require('mysql2/promise');

async function main() {
  const schemaPath = path.join(__dirname, '..', 'sql', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  // Connect without specifying database, because schema.sql drops/creates the DB
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true
  });

  console.log('Running schema.sql...');
  await conn.query(schemaSql);
  await conn.end();
  console.log('Database created.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
