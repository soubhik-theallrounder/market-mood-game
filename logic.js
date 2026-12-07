// Market mood maths for a price series. No dependencies. Works in the browser and in node.
// A series is an array of [date, close] pairs, oldest first.

const closes = s => s.map(p => p[1]);
function sma(v, n) { if (v.length < n) return NaN; let t = 0; for (let i = v.length - n; i < v.length; i++) t += v[i]; return t / n; }
function returns(v) { const r = []; for (let i = 1; i < v.length; i++) r.push(v[i] / v[i - 1] - 1); return r; }
function rsi(v, n = 14) {
  if (v.length <= n) return NaN;
  let g = 0, l = 0;
  for (let i = v.length - n; i < v.length; i++) { const d = v[i] - v[i - 1]; if (d >= 0) g += d; else l -= d; }
  if (l === 0) return 100;
  const rs = g / l; return 100 - 100 / (1 + rs);
}
function stdev(a) { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); }
function realizedVol(v, n = 20) { const r = returns(v).slice(-n); return r.length < n ? NaN : stdev(r) * Math.sqrt(252) * 100; }
function drawdownFromHigh(v, n = 252) { const w = v.slice(-n); return (v[v.length - 1] / Math.max(...w) - 1) * 100; }
const clamp = (x, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, x));
const scale = (x, a, b) => clamp((x - a) / (b - a) * 100);   // a maps to 0, b maps to 100

// Percentile of today's vol among rolling 20 day vols over the past year
function volPercentile(v, n = 20, look = 252) {
  const vols = [];
  for (let end = Math.max(n + 1, v.length - look); end <= v.length; end++) vols.push(realizedVol(v.slice(0, end), n));
  const now = vols[vols.length - 1];
  return vols.filter(x => x <= now).length / vols.length * 100;
}

function moodComponents(series) {
  const v = closes(series), last = v[v.length - 1];
  const m50 = sma(v, 50), m200 = sma(v, Math.min(200, v.length - 1));
  const ret21 = (last / v[v.length - 22] - 1) * 100;
  return {
    "Trend (price vs 50 and 200 day average)": (scale((last / m50 - 1) * 100, -6, 6) + scale((last / m200 - 1) * 100, -12, 12)) / 2,
    "Momentum (RSI 14)": scale(rsi(v, 14), 30, 70),
    "Recent move (1 month return)": scale(ret21, -8, 8),
    "Calm (low volatility is greedy)": 100 - volPercentile(v),
    "Nearness to the 1 year high": scale(drawdownFromHigh(v), -20, 0),
  };
}
function moodScore(series) {
  const c = moodComponents(series), vals = Object.values(c);
  return { score: vals.reduce((a, b) => a + b, 0) / vals.length, components: c };
}
function moodLabel(score) {
  return score < 20 ? "Extreme fear" : score < 40 ? "Fear" : score < 60 ? "Neutral" : score < 80 ? "Greed" : "Extreme greed";
}

// Does a strong US session tell you anything about the next Nifty session?
// Nasdaq date D closes after Nifty date D, so it is paired with the next Nifty trading day.
function leadLag(nifty, nasdaq) {
  const nIdx = new Map(nifty.map((p, i) => [p[0], i]));
  const pairs = [];
  for (let i = 1; i < nasdaq.length; i++) {
    const d = nasdaq[i][0];
    // first Nifty trading day strictly after d
    let j = nifty.findIndex(p => p[0] > d);
    if (j < 1) continue;
    pairs.push([nasdaq[i][1] / nasdaq[i - 1][1] - 1, nifty[j][1] / nifty[j - 1][1] - 1]);
  }
  const up = pairs.filter(p => p[0] > 0), down = pairs.filter(p => p[0] <= 0);
  const hit = a => a.length ? a.filter(p => p[1] > 0).length / a.length * 100 : NaN;
  return { n: pairs.length, correlation: correlation(pairs.map(p => p[0]), pairs.map(p => p[1])), niftyUpAfterNasdaqUp: hit(up), niftyUpAfterNasdaqDown: hit(down) };
}
function correlation(a, b) {
  const n = a.length; if (n < 3) return NaN;
  const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
  let sab = 0, sa = 0, sb = 0;
  for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; }
  return sab / Math.sqrt(sa * sb);
}

// Seeded synthetic series, used only until real data has been fetched.
function demoSeries(seed, start, drift, vol, days, startDate) {
  let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const out = []; let p = start; const d = new Date(startDate);
  while (out.length < days) {
    d.setDate(d.getDate() + 1); if (d.getDay() === 0 || d.getDay() === 6) continue;
    p *= 1 + drift + vol * gauss(); out.push([d.toISOString().slice(0, 10), Math.round(p * 100) / 100]);
  }
  return out;
}

if (typeof module !== "undefined") module.exports = { sma, returns, rsi, stdev, realizedVol, drawdownFromHigh, volPercentile, moodComponents, moodScore, moodLabel, leadLag, correlation, demoSeries, scale };
