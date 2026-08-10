const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');
require('dotenv').config();
const mysql = require('mysql2/promise');

const ROOM_TYPES = [
  '1-room', '2-room', '3-room', '4-room', '5-room',
  'exec', 'multigen', 'studio apartment', 'other-room'
];

// Map building CSV columns -> room type label
const STOCK_COLS = [
  { room_type: '1-room', sold: '1room_sold', rental: '1room_rental' },
  { room_type: '2-room', sold: '2room_sold', rental: '2room_rental' },
  { room_type: '3-room', sold: '3room_sold', rental: '3room_rental' },
  { room_type: '4-room', sold: '4room_sold', rental: null },
  { room_type: '5-room', sold: '5room_sold', rental: null },
  { room_type: 'exec', sold: 'exec_sold', rental: null },
  { room_type: 'multigen', sold: 'multigen_sold', rental: null },
  { room_type: 'studio apartment', sold: 'studio_apartment_sold', rental: null },
  { room_type: 'other-room', sold: null, rental: 'other_room_rental' }
];

function csvStream(filePath) {
  // Allow relative paths in .env (resolve relative to project root)
  const p = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  return fs.createReadStream(p).pipe(parse({ columns: true, trim: true }));
}

function toIntOrNull(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function toBoolOrNull(v) {
  if (v === undefined || v === null || v === '') return null;
  if (v === 'Y' || v === '1' || v === 1) return 1;
  if (v === 'N' || v === '0' || v === 0) return 0;
  const s = String(v).toLowerCase();
  if (s === 'true') return 1;
  if (s === 'false') return 0;
  return null;
}

async function ensureRoomTypes(conn) {
  for (const rt of ROOM_TYPES) {
    await conn.query('INSERT IGNORE INTO room_type (room_type) VALUES (?)', [rt]);
  }
}

async function loadTownMap(townMapCsv) {
  // CSV columns: bldg_contract_town, town
  const map = new Map();
  if (!townMapCsv || !fs.existsSync(townMapCsv)) return map;

  for await (const row of csvStream(townMapCsv)) {
    const code = String(row.bldg_contract_town || '').trim();
    const name = String(row.town || '').trim();
    if (code && name) map.set(code, name);
  }
  return map;
}

async function seed() {
  const dataMode = (process.env.DATA_MODE || 'sample').toLowerCase();
  const resaleCsv = process.env.RESALE_CSV;
  const buildingCsv = process.env.BUILDING_CSV;
  const townMapCsv = process.env.TOWN_MAP_CSV;

  if (!resaleCsv || !buildingCsv) {
    throw new Error('RESALE_CSV and BUILDING_CSV must be set in .env');
  }

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: false
  });

  console.log('Seeding lookup tables...');
  await ensureRoomTypes(conn);

  // town map (code -> name)
  const townMap = await loadTownMap(townMapCsv);

  // 1) Seed towns + buildings
  console.log('Loading buildings...');
  const buildingIdByAddr = new Map(); // key: town_code|blk|street -> building_id

  let buildingsInserted = 0;
  for await (const row of csvStream(buildingCsv)) {
    const town_code = String(row.bldg_contract_town || '').trim() || 'UNKNOWN';
    const town_name = townMap.get(town_code) || town_code;

    // Ensure town exists
    await conn.query(
      'INSERT IGNORE INTO town (town_code, town_name) VALUES (?, ?)',
      [town_code, town_name]
    );

    const blk_no = String(row.blk_no || '').trim();
    const street = String(row.street || '').trim();

    // Insert building (IGNORE duplicates by unique constraint)
    await conn.query(
      `INSERT IGNORE INTO building
        (town_code, blk_no, street, max_floor_lvl, year_completed,
         residential, commercial, market_hawker, miscellaneous, multistorey_carpark,
         precinct_pavilion, total_dwelling_units)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        town_code,
        blk_no,
        street,
        toIntOrNull(row.max_floor_lvl),
        toIntOrNull(row.year_completed),
        toBoolOrNull(row.residential),
        toBoolOrNull(row.commercial),
        toBoolOrNull(row.market_hawker),
        toBoolOrNull(row.miscellaneous),
        toBoolOrNull(row.multistorey_carpark),
        toBoolOrNull(row.precinct_pavilion),
        toIntOrNull(row.total_dwelling_units)
      ]
    );

    // Get building_id
    const [[b]] = await conn.query(
      'SELECT building_id FROM building WHERE town_code=? AND blk_no=? AND street=?',
      [town_code, blk_no, street]
    );

    const key = `${town_code}|${blk_no}|${street}`;
    buildingIdByAddr.set(key, b.building_id);

    // Seed stock rows
    for (const sc of STOCK_COLS) {
      const sold_units = sc.sold ? toIntOrNull(row[sc.sold]) : null;
      const rental_units = sc.rental ? toIntOrNull(row[sc.rental]) : null;

      // Insert only if at least one value exists (keeps table smaller)
      if (sold_units === null && rental_units === null) continue;

      await conn.query(
        `INSERT INTO building_room_stock (building_id, room_type, sold_units, rental_units)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE sold_units=VALUES(sold_units), rental_units=VALUES(rental_units)`,
        [b.building_id, sc.room_type, sold_units, rental_units]
      );
    }

    buildingsInserted += 1;
    if (buildingsInserted % 1000 === 0) console.log(`...buildings processed: ${buildingsInserted}`);
  }

  // 2) Seed flat_type and flat_model + transactions
  console.log('Loading resale transactions (and flat_type/flat_model)...');

  let txCount = 0;

  for await (const row of csvStream(resaleCsv)) {
    const flat_type = String(row.flat_type || '').trim();
    const flat_model = String(row.flat_model || '').trim();
    await conn.query('INSERT IGNORE INTO flat_type (flat_type) VALUES (?)', [flat_type]);
    await conn.query('INSERT IGNORE INTO flat_model (flat_model) VALUES (?)', [flat_model]);

    const blk_no = String(row.block || '').trim();
    const street = String(row.street_name || '').trim();

    let building_id = null;

    // matching using town + block + street (avoids rare collisions).
    // Resale CSV gives a town name, building CSV uses town code.
    // I resolve this by looking up town_code by town_name in the town table.
    const town_name = String(row.town || '').trim();
    let town_code = null;

    if (town_name) {
      const [[t]] = await conn.query(
        'SELECT town_code FROM town WHERE town_name = ? LIMIT 1',
        [town_name]
      );
      if (t) town_code = t.town_code;
    }

    // If cannot resolve a town_code, fall back to using the town name as a code.
    if (!town_code) {
      town_code = town_name || 'UNKNOWN_TOWN';
      await conn.query(
        'INSERT IGNORE INTO town (town_code, town_name) VALUES (?, ?)',
        [town_code, town_name || town_code]
      );
    }

    // 1) Try exact building match by (town_code, blk_no, street)
    const [[exact]] = await conn.query(
      'SELECT building_id FROM building WHERE town_code=? AND blk_no=? AND street=? LIMIT 1',
      [town_code, blk_no, street]
    );
    if (exact) {
      building_id = exact.building_id;
    } else {
      // 2) Fallback: match by (blk_no, street) if exact isn't found (rare data gaps)
      const [[fallback]] = await conn.query(
        'SELECT building_id FROM building WHERE blk_no=? AND street=? LIMIT 1',
        [blk_no, street]
      );
      if (fallback) {
        building_id = fallback.building_id;
      } else {
        // 3) Create a minimal building record so the transaction has a valid FK
        await conn.query(
          'INSERT IGNORE INTO building (town_code, blk_no, street) VALUES (?, ?, ?)',
          [town_code, blk_no, street]
        );
        const [[b]] = await conn.query(
          'SELECT building_id FROM building WHERE town_code=? AND blk_no=? AND street=? LIMIT 1',
          [town_code, blk_no, street]
        );
        building_id = b.building_id;
      }
    }

    await conn.query(
      `INSERT INTO resale_transaction
       (building_id, flat_type, flat_model, month, storey_range, floor_area_sqm,
        lease_commence_date, remaining_lease, resale_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        building_id,
        flat_type,
        flat_model,
        String(row.month || '').trim(),
        String(row.storey_range || '').trim() || null,
        row.floor_area_sqm === '' ? null : Number(row.floor_area_sqm),
        toIntOrNull(row.lease_commence_date),
        String(row.remaining_lease || '').trim() || null,
        // resale_price is stored as INT in schema; dataset may show decimals like "400000.0"
        Math.round(Number(row.resale_price))
      ]
    );

    txCount += 1;
    if (txCount % 2000 === 0) console.log(`...transactions inserted: ${txCount}`);
  }

  console.log(`Done. Inserted transactions: ${txCount}`);
  await conn.end();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
