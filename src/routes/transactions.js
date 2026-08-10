const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  const town_code = (req.query.town_code || '').trim();
  const flat_type = (req.query.flat_type || '').trim();
  const flat_model = (req.query.flat_model || '').trim();
  const from = (req.query.from || '').trim();
  const to = (req.query.to || '').trim();
  // Safe limit handling (avoid NaN / negative / huge values)
  let limit = parseInt(String(req.query.limit || '100'), 10);
  if (!Number.isFinite(limit) || limit <= 0) limit = 100;
  if (limit > 500) limit = 500;

  const [towns] = await req.db.query(`SELECT town_code, town_name FROM town ORDER BY town_name`);
  const [flatTypes] = await req.db.query(`SELECT flat_type FROM flat_type ORDER BY flat_type`);
  const [flatModels] = await req.db.query(`SELECT flat_model FROM flat_model ORDER BY flat_model`);

  const where = [];
  const params = [];

  if (town_code) { where.push('b.town_code = ?'); params.push(town_code); }
  if (flat_type) { where.push('rt.flat_type = ?'); params.push(flat_type); }
  if (flat_model) { where.push('rt.flat_model = ?'); params.push(flat_model); }
  if (from) { where.push('rt.month >= ?'); params.push(from); }
  if (to) { where.push('rt.month <= ?'); params.push(to); }

  const sql = `
    SELECT rt.transaction_id, rt.month, rt.flat_type, rt.flat_model, rt.floor_area_sqm, rt.resale_price,
           b.building_id, b.blk_no, b.street, t.town_name
    FROM resale_transaction rt
    JOIN building b ON b.building_id = rt.building_id
    JOIN town t ON t.town_code = b.town_code
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY rt.month DESC, rt.transaction_id DESC
    LIMIT ?
  `;

  params.push(limit);
  const [rows] = await req.db.query(sql, params);

  res.render('transactions', {
    rows, towns, flatTypes, flatModels,
    town_code, flat_type, flat_model, from, to, limit
  });
});

module.exports = router;
