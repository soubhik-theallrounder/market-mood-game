"""Fetch daily closes for the Nifty 50 and the Nasdaq Composite and write data.json.

Run by the scheduled GitHub Action. Uses Yahoo Finance's public chart endpoint, which is unofficial,
so check its terms before relying on this for anything beyond personal and educational use.
Only daily closing prices are stored. If a download fails the existing data.json is left alone.
"""
import json
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

SYMBOLS = {"nifty": "^NSEI", "nasdaq": "^IXIC"}
URL = "https://query1.finance.yahoo.com/v8/finance/chart/{sym}?range=2y&interval=1d"


def fetch(sym):
    req = urllib.request.Request(URL.format(sym=sym.replace("^", "%5E")), headers={"User-Agent": "Mozilla/5.0 (market-mood-game)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    res = data["chart"]["result"][0]
    offset = res["meta"].get("gmtoffset", 0)
    out = []
    for ts, c in zip(res["timestamp"], res["indicators"]["quote"][0]["close"]):
        if c is None:
            continue
        day = (datetime.fromtimestamp(ts, timezone.utc) + timedelta(seconds=offset)).strftime("%Y-%m-%d")
        out.append([day, round(c, 2)])
    return out


def main():
    series = {}
    for name, sym in SYMBOLS.items():
        series[name] = fetch(sym)
        if len(series[name]) < 250:
            sys.exit(f"{name}: only {len(series[name])} rows, not writing")
    doc = {"demo": False, "source": "Yahoo Finance daily closes", "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"), "series": series}
    with open("data.json", "w") as f:
        json.dump(doc, f, separators=(",", ":"))
    print({k: (v[0][0], v[-1][0], len(v)) for k, v in series.items()})


if __name__ == "__main__":
    main()
