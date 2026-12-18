# Periodic Table of Social Media: dataset

Data behind the half-life post, the timeline slider and the size view.
Compiled 2026-12-15. Every figure links to the source it was read from.

## Files

| File | What it holds |
|---|---|
| `elements.csv` | One row per element (69): launch, shutdown, lifespan, latest and peak user figures with metric, date, source and confidence. |
| `milestones.csv` | 130 dated user figures, several per platform where they exist. This is the growth series for the timeline slider. |
| `build.py` | Generates both CSVs from the hand-checked figures it contains. Edit figures there, then run `python build.py .` |
| `wikipedia-revisions.txt` | The Wikipedia revision read for each element, so every `oldid=` link shows exactly the text used. |

## Metrics: these are not comparable

Platforms count different things. Always keep the metric next to the number, and show it on the tile.

| `metric` | Meaning |
|---|---|
| `MAU` | Monthly active users (each company defines "active" its own way) |
| `DAU` | Daily active users |
| `DAUq` | Reddit's "daily active uniques" (logged-in and logged-out) |
| `registered` | Accounts ever created; always larger than active, includes dead and duplicate accounts |
| `users` | The source didn't say which; treat as loose |
| `monthly_visitors` | Unique visitors per month (Quora, Medium) |
| `paying` | Paying subscribers only (Substack) |
| `concurrent` | Online at the same moment (IRC) |

## Confidence

- **A**: company announcement read directly.
- **B**: Wikipedia, citing a company or press figure (pinned revision), or a company earnings figure reported by financial press.
- **C**: third-party estimate or live tracker (FediDB, TikTok and X estimates).
- **D**: secondhand or flagged as unreliable. AIM's 63M (2006) is the only D used as a headline figure; sources for AIM range from 34M to 100M.

## Coverage

- 62 of 69 elements have at least one figure.
- **No figure found:** Usenet, Blogger, WordPress, Orkut (Google never disclosed), Digg, Tumblr (third-party estimates conflict, 60M to 135M), Hacker News.
- **Full growth curves** only exist for the big public companies (Facebook, Instagram, WhatsApp, Spotify, Pinterest, Snap, Reddit) plus Bluesky, Mastodon and Google+. Everything else has one to three points.
- **Activity rates** (DAU/MAU) appear only for Steam, Telegram, BeReal and Snapchat in this data.
- **Federated series:** a FediDB snapshot taken 2026-12-15 (registered users, MAU and server count per software). FediDB only counts servers it crawls, so these are floors. Mastodon's Wikipedia registered count (10M, 2023) is above FediDB's 8.8M for this reason. diaspora* isn't on FediDB (it doesn't use ActivityPub). Misskey, Mobilizon and GoToSocial servers mostly don't report activity.

## Table corrections to consider

The table's years mostly match. Check these:

- **Six Degrees:** Wikipedia says it closed 30 Dec 2000; the table says 2001.
- **WordPress:** 2003 is the software; WordPress.com launched in 2005.
- **Friendster:** Wikipedia records a relaunch (announced 2023, live April 2026). Still "decayed", or a footnote?
- **Launch vs public launch:** SoundCloud (2007/2008), Quora (2009/2010) and Bluesky (2023 invite-only, 2024 public) differ.

## Half-life

The 9 decayed elements lived 4, 4, 8, 10, 13, 14, 20, 22 and 28 years. The median is **13 years**.
The 1990s messengers lasted 14 to 28 years; Google+ and Vine lasted 8 and 4.
Nine is a small sample: call it a pattern, not a law.

## Size view

- Scale tile **area**, not width, to users: side ∝ √users.
- The range runs from about 100 users (Funkwhale MAU) to 3B (Facebook): seven orders of magnitude. Use a log scale, or the federated series disappears.
- Use `peak_users` for decayed elements and `latest_users` for live ones, and mark the metric (for example, a dashed outline for `registered`).
