"""Learn how long an order will take from what the kitchen can see when it arrives."""
import copy

import numpy as np
from sklearn.linear_model import QuantileRegressor

from .model import day


def orders(c, seeds):
    """Order history at quiet, normal and very busy volumes, with the surge switch off so that long queues are seen too."""
    d = copy.deepcopy(c)
    d["surge"] = {"stop": 1e9, "start": 0}
    X, y = [], []
    for s in seeds:
        d["orders_a_day"] = c["orders_a_day"] * (0.7 + 0.3 * (s % 4))
        for o in day(d, s):
            if o["status"] in ("kept", "late"):
                X.append(o["x"])
                y.append(o["end"] - o["t"])
    return np.array(X), np.array(y)


def learn(c, seeds=range(5000, 5012)):
    X, y = orders(c, seeds)
    m = QuantileRegressor(quantile=c["live"]["quantile"], alpha=0, solver="highs").fit(X, y)
    return [round(float(v), 4) for v in [m.intercept_, *m.coef_]]


def check(c, coef, seeds=range(6000, 6020)):
    """Share of unseen orders that arrive inside the learned promise, against always promising the same time."""
    X, y = orders(c, seeds)
    p = np.maximum(c["live"]["floor"], np.ceil(coef[0] + X @ np.array(coef[1:])))
    busy = X[:, 0] + X[:, 1] > 6
    f = c["fixed_promise"]
    return {"orders": len(y), "kept": (y <= p).mean(), "fixed": (y <= f).mean(), "busy_kept": (y[busy] <= p[busy]).mean(), "busy_fixed": (y[busy] <= f).mean(), "average_promise": p.mean(), "busy_share": busy.mean()}
