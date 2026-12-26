# Ten minute kitchen

> **What should an app promise when the kitchen is full?** Follow the queue. The late orders were waiting for riders, not for food.

What should a quick-food app promise when the kitchen is full? You run a 3D kitchen through the dinner rush, then compare your promises with an app that always says 12 minutes and with one that lets its promise follow the queue.

**[Open the kitchen](https://harshpaswanpro.github.io/ten-minute-kitchen/)**

![A small open kitchen on a wet street at night. A neon sign shows the promised minutes and riders wait on scooters.](assets/street.jpg)

Twelve customers ask how long it will take. You choose the minutes on the neon sign, watch the food cook and the riders leave, and see which promises you kept.

## Why I made it

I sorted 445 critical Google Play reviews (1 to 3 stars, 2026) of a 10-minute food app. 118 of them, about 27%, describe a broken promise:

| What happened | Reviews |
|---|---|
| Food came much later than the app said | 63 |
| The order was accepted, then cancelled | 34 |
| The app closed for "surge" or maintenance | 21 |
| Food on the menu had run out | 18 |

A review can be in more than one row. Google chose which reviews to show, so these are not shares of all orders. Many other reviews are about refunds, support and food quality, which this project does not cover.

## What it found

On a busy day with 720 customers, averaged over 100 simulated days:

| Choice | Late or cancelled | Delivered |
|---|---|---|
| Always 12 minutes | 158 | 667 |
| One more griddle | 150 | 668 |
| One more rider | 119 | 674 |
| Promise follows the queue | 43 | 663 |
| Follows the queue, stock linked to the app | 29 | 676 |

- **Riders were the hold-up, not the kitchen.** Late orders waited 5.2 minutes for a rider. On-time orders waited 0.4 (`sql/where_time_goes.sql`).
- **On a normal day of 480 customers it matters less:** 45 broken promises against 26.
- **Hiding slow dishes did almost nothing,** because cooking was not the hold-up.
- **A longer fixed promise is a fair rival.** Always saying 15 minutes breaks 67 promises and delivers 637 orders.
- **It depends on patience.** If half of customers leave when told 16 minutes instead of 25, following the queue delivers 601 orders against 621.

![Late and cancelled orders for each choice](assets/broken.png)

## How it works

- `src/kitchen/model.py` runs the day: customers, four cooking stations, packing and riders. Every choice meets the same customers.
- `src/kitchen/promise.py` learns the promise with quantile regression from the work waiting, the riders out and the size of the order. On unseen simulated days, 96% of orders beat the promise (93% when busy). It aims for 85%, but never promises less than 12 minutes.
- `sql/` finds where late orders lose time, using DuckDB.
- `web/` runs the same model in the browser, on a 3D street made in code with three.js (`street.js`). A test checks that it matches Python.

```
pip install -e ".[dev]"
python -m kitchen      # writes reports/, assets/broken.png and web/data.json
pytest -q
npm install && npm run build
```

## Limits

The kitchen, times, riders and customers are made up (`config.yml`), and I had no company data. How fast people give up when told a longer time is a guess. Riders take orders in the order they were placed, one at a time. The model leaves out traffic, rain, wrong orders and customers who never return. A real team should test this on a few kitchens first.

A practice project by Harsh Paswan. Not connected to any food company.

**[See all my projects](https://harshpaswanpro.github.io/)** in one room.
