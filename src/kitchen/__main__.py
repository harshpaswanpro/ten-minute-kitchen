"""python -m kitchen: learn the promise, compare the choices and write reports/ and web/data.json."""
import copy
import csv
import json
import pathlib

import duckdb
import matplotlib
import yaml

from .model import day, score
from .promise import check, learn

matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = pathlib.Path(__file__).parents[2]
DAYS = range(1, 101)
BUSY = 1.5


def average(c, **choice):
    total = {}
    for s in DAYS:
        for k, v in score(day(c, s, **choice)).items():
            total[k] = total.get(k, 0) + v / len(DAYS)
    return {k: round(v, 1) for k, v in total.items()}


def main():
    c = yaml.safe_load((ROOT / "config.yml").read_text())
    coef = learn(c)
    live = {"mode": "live", "coef": coef}
    choices = {
        "Always 12 minutes": {},
        "Always 12, one more griddle": {"slots": [2, 4, 4, 2]},
        "Always 12, one more rider": {"riders": c["riders"] + 1},
        "Promise follows the queue": live,
        "Follows the queue, stock linked": {**live, "sync": True},
        "Same, and hide slow food": {**live, "sync": True, "hide": True},
    }
    out = {"coef": coef, "promise": {k: round(float(v), 3) for k, v in check(c, coef).items()}, "days": len(DAYS)}
    for name, volume in (("normal", 1), ("busy", BUSY)):
        d = copy.deepcopy(c)
        d["orders_a_day"] = c["orders_a_day"] * volume
        out[name] = {k: average(d, **v) for k, v in choices.items()}
    busy = copy.deepcopy(c)
    busy["orders_a_day"] = c["orders_a_day"] * BUSY
    out["patience"] = {}
    for half in (12, 16, 20, 25, 30):
        d = copy.deepcopy(busy)
        d["patience"]["half"] = half
        out["patience"][half] = {"fixed": average(d), "live": average(d, **live)}
    out["other_fixed_promises"] = {}
    for f in (15, 20):
        d = copy.deepcopy(busy)
        d["fixed_promise"] = f
        out["other_fixed_promises"][f] = average(d)
    (ROOT / "reports").mkdir(exist_ok=True)
    with open(ROOT / "reports/orders.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow("day id placed promise first_cook cooked ready picked_up delivered status".split())
        for s in range(1, 11):
            for i, o in enumerate(day(busy, s)):
                r = lambda v: "" if v is None else round(v, 2)
                done = "ready" in o
                w.writerow([s, i, r(o["t"]), o["promise"], *([r(min(e[2] for e in o["cook"])), r(max(e[3] for e in o["cook"])), r(o["ready"]), r(o["go"]), r(o["end"])] if done else [""] * 5), o["status"]])
    db = duckdb.connect()
    db.execute(f"CREATE TABLE orders AS SELECT * FROM read_csv('{ROOT}/reports/orders.csv')")
    out["sql"] = {q.stem: db.execute(q.read_text()).df().to_dict("records") for q in sorted((ROOT / "sql").glob("*.sql"))}
    (ROOT / "reports/results.json").write_text(json.dumps(out, indent=1))
    (ROOT / "web/data.json").write_text(json.dumps({"config": c, "coef": coef}))
    t = out["busy"]
    fig, ax = plt.subplots(figsize=(8, 3.6))
    names = list(t)[::-1]
    a, b = [t[n]["late"] for n in names], [t[n]["cancelled"] for n in names]
    ax.barh(names, a, color="#c4472b", label="Late")
    ax.barh(names, b, left=a, color="#e9a38f", label="Cancelled")
    for i, n in enumerate(names):
        ax.text(a[i] + b[i] + 2, i, round(a[i] + b[i]), va="center")
    ax.set_title(f"Broken promises on a busy day ({busy['orders_a_day']:.0f} customers)", loc="left")
    ax.spines[["top", "right"]].set_visible(False)
    ax.legend(frameon=False, loc="lower right")
    fig.tight_layout()
    fig.savefig(ROOT / "assets/broken.png", dpi=160)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
