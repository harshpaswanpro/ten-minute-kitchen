"""One kitchen, one day. Every way of making promises meets exactly the same customers."""
import math

NAMES = ["Drinks", "Griddle", "Oven", "Fryer"]


def rng(seed):
    """mulberry32, so Python and the web page draw the same numbers."""
    a = seed & 0xFFFFFFFF

    def f():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = a
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return f


def bell(r):
    return math.sqrt(-2 * math.log(1 - r())) * math.cos(2 * math.pi * r())


def pick(shares, u):
    for i, s in enumerate(shares):
        u -= s
        if u < 0:
            return i
    return len(shares) - 1


def demand(c, seed):
    """Customers for one day: when they come, what they want and all the luck that will meet them."""
    r, out, total = rng(seed), [], sum(c["hours"])
    shares = [c["stations"][n]["share"] for n in NAMES]
    for h, w in enumerate(c["hours"]):
        for s in range(3):
            start = c["open"] + h * 60 + s * 20
            rate = c["orders_a_day"] * w / total / 60 * math.exp(c["bursts"] * bell(r) - c["bursts"] ** 2 / 2)
            t = start - math.log(1 - r()) / rate
            while t < start + 20:
                n = 1 + pick(c["items"], r())
                items = [[pick(shares, r()), 0.6 - 0.4 * math.log(1 - r()), r()] for _ in range(n)]
                out.append({"t": t, "items": items, "ride": max(1.2, c["ride"]["mean"] + c["ride"]["sd"] * bell(r)), "mind": r(), "swap": r(), "other": r()})
                t -= math.log(1 - r()) / rate
    return out


def accepts(c, promise, u):
    p = c["patience"]
    f = lambda m: 1 / (1 + math.exp((m - p["half"]) / p["spread"]))
    return u < min(1, f(promise) / f(10))


def features(c, state, items, t):
    """What the kitchen can see when an order comes in: work waiting at its stations and orders waiting for riders."""
    wait = 0
    for s in {i[0] for i in items}:
        st = c["stations"][NAMES[s]]
        ahead = sum(1 for e in state["ends"][s] if e > t)
        mine = sum(1 for i in items if i[0] == s)
        wait = max(wait, max(0, ahead + mine - st["slots"]) * st["mean"] / st["slots"] + st["mean"])
    trips = sum(1 for e in state["back"] if e > t)
    trip = 2 * c["ride"]["mean"] + c["door"]
    return [wait, max(0, trips + 1 - state["riders"]) * trip / state["riders"], len(items)]


def day(c, seed, mode="fixed", sync=False, hide=False, coef=None, riders=None, slots=None, customers=None):
    """mode 'fixed': one promise and a surge switch. mode 'live': the promise follows the queue."""
    riders = riders or c["riders"]
    slots = slots or [c["stations"][n]["slots"] for n in NAMES]
    free, bikes = [[0.0] * s for s in slots], [0.0] * riders
    state = {"ends": [[] for _ in slots], "back": [], "riders": riders}
    live, shut, log = [], False, []
    for o in customers if customers is not None else demand(c, seed):
        t, items = o["t"], [list(i) for i in o["items"]]
        state["ends"] = [[e for e in q if e > t] for q in state["ends"]]
        state["back"] = [e for e in state["back"] if e > t]
        live = [e for e in live if e > t]
        row = {"t": t, "items": items, "x": None, "promise": None, "end": None, "status": None}
        log.append(row)
        if mode == "fixed":
            shut = len(live) >= c["surge"]["stop"] or (shut and len(live) > c["surge"]["start"])
            if shut:
                row["status"] = "closed"
                continue
        if hide:
            long = [len(q) * c["stations"][NAMES[s]]["mean"] / slots[s] > c["hide"]["wait"] for s, q in enumerate(state["ends"])]
            if any(long[i[0]] for i in items):
                calm = [s for s in range(len(slots)) if not long[s]]
                if o["swap"] >= c["hide"]["switch"] or not calm:
                    row["status"] = "left"
                    continue
                for i in items:
                    if long[i[0]]:
                        i[0] = calm[int(o["other"] * len(calm))]
        x = features(c, state, items, t)
        promise = c["fixed_promise"]
        if mode == "live":
            promise = max(c["live"]["floor"], math.ceil(coef[0] + sum(a * b for a, b in zip(coef[1:], x))))
        row["x"], row["promise"] = x, promise
        if promise > c["live"]["most"] or not accepts(c, promise, o["mind"]):
            row["status"] = "left"
            continue
        out = c["sold_out_synced"] if sync else c["sold_out"]
        row["cook"], stopped = [], None
        for i in items:
            q = free[i[0]]
            k = q.index(min(q))
            start = max(t, q[k])
            if i[2] < out:
                stopped = max(stopped or 0, start + c["call"])
                continue
            q[k] = start + i[1] * c["stations"][NAMES[i[0]]]["mean"]
            state["ends"][i[0]].append(q[k])
            row["cook"].append([i[0], k, start, q[k]])
        if stopped:
            row["status"], row["end"] = "cancelled", stopped
            live.append(stopped)
            continue
        ready = max(e[3] for e in row["cook"]) + c["pack"]
        k = bikes.index(min(bikes))
        go = max(ready, bikes[k])
        end = go + o["ride"] + c["door"]
        bikes[k] = end + o["ride"]
        state["back"].append(bikes[k])
        live.append(end)
        row.update(ready=ready, rider=k, go=go, end=end, back=bikes[k], status="kept" if end - t <= promise else "late")
    return log


def score(log):
    n = {k: 0 for k in ("kept", "late", "cancelled", "closed", "left")}
    for o in log:
        n[o["status"]] += 1
    return n
