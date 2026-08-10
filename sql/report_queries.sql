-- Q1: Average resale price by town and flat type (most transactions first)
SELECT
  t.town_name,
  rt.flat_type,
  COUNT(*) AS transactions,
  ROUND(AVG(rt.resale_price), 0) AS avg_resale_price
FROM resale_transaction rt
JOIN building b ON b.building_id = rt.building_id
JOIN town t ON t.town_code = b.town_code
GROUP BY t.town_name, rt.flat_type
ORDER BY transactions DESC
LIMIT 20;

-- Q2: Top 20 highest-priced resale transactions (with building address)
SELECT
  rt.resale_price,
  rt.month,
  rt.flat_type,
  rt.flat_model,
  b.blk_no,
  b.street,
  t.town_name
FROM resale_transaction rt
JOIN building b ON b.building_id = rt.building_id
JOIN town t ON t.town_code = b.town_code
ORDER BY rt.resale_price DESC
LIMIT 20;

-- Q3: Monthly trend of average resale price for a chosen town and flat type
SELECT
  rt.month,
  ROUND(AVG(rt.resale_price), 0) AS avg_resale_price,
  COUNT(*) AS transactions
FROM resale_transaction rt
JOIN building b ON b.building_id = rt.building_id
JOIN town t ON t.town_code = b.town_code
WHERE t.town_name = 'ANG MO KIO'
  AND rt.flat_type = '4 ROOM'
GROUP BY rt.month
ORDER BY rt.month;

-- Q4: Stock summary: sold vs rental units by town and room type
SELECT
  t.town_name,
  s.room_type,
  SUM(COALESCE(s.sold_units,0)) AS sold_units,
  SUM(COALESCE(s.rental_units,0)) AS rental_units
FROM building_room_stock s
JOIN building b ON b.building_id = s.building_id
JOIN town t ON t.town_code = b.town_code
GROUP BY t.town_name, s.room_type
ORDER BY t.town_name, s.room_type;
