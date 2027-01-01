# Gym

A private gym log for one person. It works offline and keeps everything on the phone, with an online backup for those who want one.

- **Workout**: pick the gym, pick the exercise, turn two wheels, save. The wheels start where the last workout was, and each exercise says what to aim for within 8 to 12 reps.
- **Week**: sets done and left for each muscle, and the kilograms of each week.
- **Progress**: estimated strength with its trend and uncertainty, and the reps reached at each weight.
- **History**: every workout, which can be corrected or deleted.
- **Settings**: three dark themes, text size, the online backup, backup files and safety copies.

![Starting, picking an exercise, logging a set, and its options](docs/pictures/app-1.png)
![The week, every exercise, the strength of one, and history](docs/pictures/app-2.png)

## Run it

```
npm install
git config core.hooksPath .githooks
npm run dev
```

| Check | |
| --- | --- |
| `npm run lint` | Style, and no colors outside the tokens |
| `npm run typecheck` | Types |
| `npm test` | Rules, calculations, storage and the direction of imports |
| `npm run e2e` | The built app in Chrome and in WebKit, the engine of iPhones |

`SHOTS=1 npx playwright test shots` saves a picture of every screen in `test-results/shots`.

## How it is built

React, TypeScript, Vite, Dexie on IndexedDB, and plain CSS with variables. Imports point one way, and a test enforces it:

```
domain  <-  application  <-  data
                ^
      app, components, pages (the screens)
main.tsx puts the parts together
```

- `src/domain`: what the app knows about training. No browser, no database, no React.
- `src/application`: what a user can do, backups, and the ports that storage has to fit.
- `src/application/online`: the online backup. `sync.ts` compares, `merge.ts` decides who wins, `onlineBackup.ts` decides when.
- `src/data`: storage on the phone, and the way to the backup server.
- `src/theme/tokens.css`: every color, size and font.

Why things are the way they are is in [docs/adr](docs/adr) and [docs/design.md](docs/design.md).

## Put it on an iPhone

Every push to `main` is checked and then published by [the workflow](.github/workflows/deploy.yml), once **Settings → Pages → Source** is set to **GitHub Actions**. Open the address in Safari, tap Share, then **Add to Home Screen**.

Workouts belong to the web address and to the installed app. Before changing the address, save a backup file.

## Online backup

A build has it only when `VITE_BACKUP_URL` names a server, as the workflow does. The server's own code is not here. The browser tests answer in its place.

## Before a release

- Never edit version 1 of the database once it is on a phone. Add version 2 with an upgrade, make a safety copy before it runs, and raise `BACKUP_VERSION`.
- Never rename an exercise id in `src/domain/catalog.ts`. Sets point at them, and a test holds the list.
