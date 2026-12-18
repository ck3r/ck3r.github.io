# _brand

Source art. Not published (Jekyll skips `_` folders). Nothing here is
on the site yet.

| File | What |
|---|---|
| `qart-7-stacked.png`, `.svg` | QArt code #7: CK3R / .DEV in two rows, the period a solid module. The pick. |
| `qart-4-tall.png`, `.svg` | QArt code #4: the tall version in the 9-pixel font. Backup. |

Both scan to `HTTPS://CK3R.DEV#` plus a long run of filler digits that
draws the letters.

The SVGs were traced from the PNGs one module at a time (8px modules,
41 x 41 with the quiet zone) and checked to decode the same.

## If #7 goes on the site

Tried once in the homepage footer, beside the barcode, then taken off
for now. What it took:

- `<img src="/assets/qart.svg" width="82" height="82" alt="QR code for ck3r.dev">`:
  82px keeps every one of the 41 modules 2px, so it stays crisp. Keep
  its white ground in dark mode, or it won't scan.
- In `assets/site.js`, tidy the filler out of the address bar after a scan:
  `if (/^#\d{20,}$/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);`
- Scan it from a phone, on screen and printed small, before it ships.

Not a brand mark: a QR code is tied to one URL and blurs at icon sizes.
Use it as a stamp beside the mark, once there is one.
