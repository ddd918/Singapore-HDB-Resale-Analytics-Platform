const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  const sql1 = `SELECT t.town_name, rt.flat_type, COUNT(*) AS transactions, ROUND(AVG(rt.resale_price),0) AS avg_resale_price
FROM resale_transaction rt
JOIN building b ON b.building_id = rt.building_id
JOIN town t ON t.town_code = b.town_code
GROUP BY t.town_name, rt.flat_type
ORDER BY transactions DESC
LIMIT 10;`;

  const [q1] = await req.db.query(sql1);

  const sql2 = `SELECT rt.resale_price, rt.month, rt.flat_type, rt.flat_model,
       b.building_id, b.blk_no, b.street, t.town_name
FROM resale_transaction rt
JOIN building b ON b.building_id = rt.building_id
JOIN town t ON t.town_code = b.town_code
ORDER BY rt.resale_price DESC
LIMIT 10;`;

  const [q2] = await req.db.query(sql2);

  const sql3 = `SELECT t.town_name, s.room_type,
       SUM(COALESCE(s.sold_units,0)) AS sold_units,
       SUM(COALESCE(s.rental_units,0)) AS rental_units
FROM building_room_stock s
JOIN building b ON b.building_id = s.building_id
JOIN town t ON t.town_code = b.town_code
GROUP BY t.town_name, s.room_type
ORDER BY t.town_name, s.room_type
LIMIT 50;`;

  const [q3] = await req.db.query(sql3);

  res.render('queries', { q1, q2, q3, sql1, sql2, sql3 });
});

module.exports = router;
