-- Which hours break the most promises?
SELECT CAST(floor(placed / 60) AS INT) % 24                                       AS hour,
       count(*)                                                                   AS customers,
       round(100.0 * avg(CASE WHEN status = 'late' THEN 1 ELSE 0 END), 1)         AS late_pct,
       round(100.0 * avg(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 1)    AS cancelled_pct,
       round(100.0 * avg(CASE WHEN status = 'closed' THEN 1 ELSE 0 END), 1)       AS turned_away_pct
FROM orders
GROUP BY hour
ORDER BY late_pct DESC, hour;
