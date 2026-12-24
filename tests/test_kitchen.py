import copy
import json
import pathlib
import subprocess

import pytest
import yaml

from kitchen.model import day, demand, score
from kitchen.promise import check, learn

ROOT = pathlib.Path(__file__).parents[1]
C = yaml.safe_load((ROOT / "config.yml").read_text())
BUSY = {**copy.deepcopy(C), "orders_a_day": 720}


@pytest.fixture(scope="module")
def coef():
    return learn(C)


def total(c, **k):
    t = {}
    for s in range(1, 31):
        for a, b in score(day(c, s, **k)).items():
            t[a] = t.get(a, 0) + b
    return t


def test_every_customer_has_one_ending():
    log = day(BUSY, 3)
    assert sum(score(log).values()) == len(demand(BUSY, 3)) == len(log)


def test_demand_is_near_the_setting():
    assert sum(len(demand(C, s)) for s in range(1, 201)) / 200 == pytest.approx(480, rel=0.05)


def test_nobody_does_two_things_at_once():
    log = day(BUSY, 5)
    jobs = {}
    for o in log:
        for s, k, a, b in o.get("cook", []):
            jobs.setdefault(("cook", s, k), []).append((a, b))
        if "ready" in o:
            assert o["t"] < o["ready"] <= o["go"] < o["end"] < o["back"]
            jobs.setdefault(("bike", o["rider"]), []).append((o["go"], o["back"]))
    for v in jobs.values():
        v.sort()
        assert all(a[1] <= b[0] + 1e-9 for a, b in zip(v, v[1:]))


def test_learned_promise_holds_on_unseen_days(coef):
    r = check(C, coef)
    assert r["kept"] >= 0.85 and r["busy_kept"] >= 0.85 > r["busy_fixed"]


def test_busy_day_breaks_fewer_promises(coef):
    a, b = total(BUSY), total(BUSY, mode="live", coef=coef)
    assert b["late"] + b["cancelled"] < 0.5 * (a["late"] + a["cancelled"])
    assert b["kept"] + b["late"] > 0.97 * (a["kept"] + a["late"])


def test_linking_stock_cuts_cancelled_orders():
    assert total(C, sync=True)["cancelled"] < 0.4 * total(C)["cancelled"]


def test_web_page_runs_the_same_day(coef):
    js = """import{day}from'./web/model.js';const[c,k]=JSON.parse(process.argv[1]);
    console.log(JSON.stringify([day(c,7),day(c,7,{mode:'live',coef:k,sync:true,riders:9,slots:[2,4,4,2]})].map(d=>d.map(o=>[o.status,o.promise,o.end]))))"""
    got = json.loads(subprocess.run(["node", "--input-type=module", "-e", js, json.dumps([BUSY, coef])], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    want = [day(BUSY, 7), day(BUSY, 7, mode="live", coef=coef, sync=True, riders=9, slots=[2, 4, 4, 2])]
    for g, w in zip(got, want):
        assert len(g) == len(w)
        for (s, p, e), o in zip(g, w):
            assert (s, p) == (o["status"], o["promise"]) and (e is None or e == pytest.approx(o["end"], abs=1e-6))
