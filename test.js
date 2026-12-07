const assert = require("assert");
const L = require("./logic.js");
const close = (a, b, e = 1e-9) => assert(Math.abs(a - b) < e, `${a} vs ${b}`);

close(L.sma([1, 2, 3, 4, 5], 3), 4);
assert(Number.isNaN(L.sma([1, 2], 3)));
close(L.rsi(Array.from({ length: 30 }, (_, i) => 100 + i), 14), 100);
close(L.rsi(Array.from({ length: 30 }, (_, i) => 100 - i), 14), 0);
close(L.rsi(Array.from({ length: 30 }, (_, i) => 100 + (i % 2 ? 1 : -1) * 0.5 * (i % 2 ? 1 : 1)), 14) > 0 ? 1 : 0, 1);
close(L.drawdownFromHigh([100, 120, 90]), -25);
close(L.scale(5, 0, 10), 50); close(L.scale(-5, 0, 10), 0); close(L.scale(50, 0, 10), 100);
close(L.correlation([1, 2, 3, 4], [2, 4, 6, 8]), 1); close(L.correlation([1, 2, 3, 4], [8, 6, 4, 2]), -1);

// A steady uptrend should read greedy, a steady fall should read fearful
const up = Array.from({ length: 300 }, (_, i) => ["d" + i, 100 * Math.pow(1.0015, i)]);
const down = Array.from({ length: 300 }, (_, i) => ["d" + i, 100 * Math.pow(0.9985, i)]);
const mu = L.moodScore(up).score, md = L.moodScore(down).score;
assert(mu > 60, "uptrend score " + mu); assert(md < 40, "downtrend score " + md);
assert(mu > md);
assert.strictEqual(L.moodLabel(10), "Extreme fear"); assert.strictEqual(L.moodLabel(50), "Neutral"); assert.strictEqual(L.moodLabel(95), "Extreme greed");
for (const s of [mu, md]) assert(s >= 0 && s <= 100);

// Lead lag: Nifty copies the previous Nasdaq session exactly
const dates = ["2025-01-01","2025-01-02","2025-01-03","2025-01-06","2025-01-07","2025-01-08","2025-01-09","2025-01-10"];
const nas = [["2025-01-01",100],["2025-01-02",102],["2025-01-03",101],["2025-01-06",103],["2025-01-07",102],["2025-01-08",104],["2025-01-09",103],["2025-01-10",105]];
// build Nifty so that its return on the day after a Nasdaq date equals that Nasdaq return
let p = 200; const nif = [[dates[0], p]];
for (let i = 1; i < dates.length; i++) { p *= nas[i - 1][1] / (i > 1 ? nas[i - 2][1] : nas[0][1]); nif.push([dates[i], p]); }
const ll = L.leadLag(nif, nas);
assert(ll.n >= 5); assert(ll.correlation > 0.9, "corr " + ll.correlation);

// demo data is repeatable and has no weekends
const a = L.demoSeries(1, 100, 0.0004, 0.01, 50, "2025-01-01"), b = L.demoSeries(1, 100, 0.0004, 0.01, 50, "2025-01-01");
assert.deepStrictEqual(a, b);
assert(a.every(([d]) => ![0, 6].includes(new Date(d).getUTCDay())));
console.log("all market mood tests passed");
