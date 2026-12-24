-- Where do late orders lose their time? One row per kind of order, in minutes.
-- orders(day, id, placed, promise, first_cook, cooked, ready, picked_up, delivered, status)
SELECT status,
       count(*)                                    AS orders,
       round(avg(delivered - placed), 1)           AS total,
       round(avg(cooked - placed), 1)              AS waiting_and_cooking,
       round(avg(picked_up - ready), 1)            AS waiting_for_a_rider,
       round(avg(delivered - picked_up), 1)        AS riding,
       round(avg(delivered - placed - promise), 1) AS past_the_promise
FROM orders
WHERE status IN ('kept', 'late')
GROUP BY status
ORDER BY status;
