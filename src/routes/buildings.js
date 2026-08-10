const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  const q = (req.query.q || '').trim();
  const like = '%' + q + '%';

  const sql = `
    SELECT b.building_id, b.blk_no, b.street, b.year_completed, b.total_dwelling_units,
           t.town_name
    FROM building b
    JOIN town t ON t.town_code = b.town_code
    WHERE (? = '')
       OR (CONCAT(b.blk_no,' ',b.street) LIKE ?)
       OR (b.blk_no LIKE ?)
       OR (b.street LIKE ?)
       OR (t.town_name LIKE ?)
    ORDER BY b.building_id
    LIMIT 200
  `;

  const [rows] = await req.db.query(sql, [q, like, like, like, like]);
  res.render('buildings', { rows, q });
});

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const [[building]] = await req.db.query(
    `SELECT b.*, t.town_name
     FROM building b
     JOIN town t ON t.town_code = b.town_code
     WHERE b.building_id = ?`,
    [id]
  );
  if (!building) return res.status(404).send('Building not found');

  const [stock] = await req.db.query(
    `SELECT room_type, sold_units, rental_units
     FROM building_room_stock
     WHERE building_id = ?
     ORDER BY room_type`,
    [id]
  );

  const [tx] = await req.db.query(
    `SELECT month, flat_type, flat_model, storey_range, floor_area_sqm, resale_price
     FROM resale_transaction
     WHERE building_id = ?
     ORDER BY month DESC, transaction_id DESC
     LIMIT 20`,
    [id]
  );

  res.render('building_detail', { building, stock, tx });
});

module.exports = router;
