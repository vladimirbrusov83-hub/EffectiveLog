# Effective Log

A private strength training log that counts **effective reps**: the last reps before
failure, which drive muscle growth. Rate each set by reps in reserve (RIR) and the app
shows how many effective reps every muscle got, per workout and per week.

**Your data never leaves your phone.** There are no accounts and no server. A full
Postgres database ([PGlite](https://pglite.dev), compiled to WebAssembly) runs inside the
browser and saves to the device. Once it's installed, the app works fully offline.

By **Vladimir Brusov**, strength coach · [vladimirbrusov83@gmail.com](mailto:vladimirbrusov83@gmail.com)

## Features

- Programs with days and planned lifts (three presets included), plus a freestyle mode
- A gym screen with last session beside today, a set sheet (weight × reps + RIR), rest-pause sets and a rest timer
- Effective reps per set, workout, muscle and week, with every total showing how many sets were rated
- Reference bands from *Hypertrophy Training — Principles That Work* (2026): 5 hard sets a week as the floor, 10–16 as the productive range, 20–40 effective reps per muscle per session
- History, personal records (Epley e1RM), stats and bodyweight
- Backup to a single JSON file and restore from it. This is the only copy outside the phone, so keep one
- Installable (Add to Home Screen) and works offline

It records and counts. It never suggests a weight.

### How effective reps are counted

`min(reps, 5 − RIR)`, floored at 0. A set rated above 4 RIR counts for nothing. Unrated
sets are left out of every total rather than counted as zero. Rest-pause mini-set reps
are all added in full.

## On iPhone

Open the link in Safari, then **Share → Add to Home Screen**, and use the app from the
home screen. Safari tabs and home-screen apps keep separate storage on iOS.

## Development

```
npm install
npm run dev      # http://localhost:3412
npm run build    # static site in out/, with an offline service worker
npm start        # serve out/
npm run check    # effective-reps rule: TypeScript vs SQL
npm run smoke    # every database function once, in memory
```

Next.js 15 (static export, webpack), React 19, Tailwind 4, PGlite. See `CLAUDE.md` for
the architecture and the traps.

## License

© 2026 Vladimir Brusov. Licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
You may share and adapt it for non-commercial purposes with credit. See `LICENSE`.
