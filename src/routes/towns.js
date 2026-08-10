const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  const [rows] = await req.db.query(
    `SELECT
       t.town_code,
       t.town_name,
       COUNT(DISTINCT b.building_id) AS buildings,
       COUNT(rt.transaction_id) AS transactions,
       ROUND(AVG(rt.resale_price), 0) AS avg_price
     FROM town t
     LEFT JOIN building b ON b.town_code = t.town_code
     LEFT JOIN resale_transaction rt ON rt.building_id = b.building_id
     GROUP BY t.town_code, t.town_name
     ORDER BY transactions DESC, buildings DESC`
  );
  res.render('towns', { rows });
});

module.exports = router;
