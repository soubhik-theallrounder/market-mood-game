# market-mood-game

A small web game built around the mood of two markets, the Nifty 50 and the Nasdaq Composite.

**Live app:** https://soubhik-theallrounder.github.io/market-mood-game/

## What it shows

- A 0 to 100 mood score for each index, from fear to greed. It is the average of five simple signals: price against its 50 and 200 day averages, RSI, the last month's move, how calm or jumpy the last 20 days were compared with the past year, and how close the index is to its one year high.
- The five signals behind each score, so you can see why the number is what it is.
- A check on whether the US leads India: how often the Nifty rose after a Nasdaq up day, and after a down day, plus the correlation. Nasdaq closes after Nifty, so each US session is paired with the next Indian session.

## The games

1. **Guess the mood.** A real stretch of past prices with the dates hidden. Say whether the market was in fear, neutral or greed at the end, and the app scores you against its own calculation.
2. **Tomorrow's call.** Pick whether the Nifty closes up or down next. The call is saved in your browser and settled when newer data arrives, with a running record.

## Where the data comes from

`update_data.py` downloads two years of daily closes for both indices and writes `data.json`. A scheduled GitHub Action (`.github/workflows/update-data.yml`) runs it after the Indian close and after the US close, and commits the file if it changed. You can also run the workflow by hand from the Actions tab.

Until the first successful run, the page shows clearly labelled **demo data** (synthetic prices) so the app still works.

The script uses Yahoo Finance's public chart endpoint, which is unofficial. Check the terms of whichever data source you use before relying on this beyond personal and educational use. Only daily closing prices are stored.

## Run it
Open `index.html` through any local web server (it reads `data.json`). The maths is in `logic.js` and `node test.js` runs the tests: trend and RSI checks, an uptrend must read greedy and a downtrend fearful, the lead-lag pairing, and repeatable demo data.

## Ideas to take it further
India VIX and the US VIX as direct fear gauges, a back-test of "buy at extreme fear", gold, crude and the dollar index, and a leaderboard.

Not investment advice. MIT licensed.
