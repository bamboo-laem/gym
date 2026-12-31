# GymTracker

Read `HANDOFF.md` in this folder first, if it is there. It says how the user works, their taste, and how the code is built.
It is private: never commit it.

- The user decides and you build. New looks, motion and sounds are approved from pictures or a demo before they are built in. Publishing needs a yes each time.
- Losing data is the worst outcome. Never edit a released database version or rename a saved id.
- `C:\PROJECTS_2026\HabitTracker` is the model to learn from. Never change it, and never use its storage names: both apps may share one web address.
- Imports point one way: domain ← application ← data, with the UI outside. A test enforces it. Do not loosen it.
- Rules and calculations belong in `src/domain`, with a test. Colors and spacing come from `src/theme/tokens.css`.
- Use the `anti-ui-slop` skill for every new screen, and `dataviz` for every chart. The user's taste wins over any skill.
- Keys, the user's email and private files never reach GitHub or the chat.
- Before finishing: `npm run lint`, `npm run typecheck`, `npm test`, `npm run e2e`. Say what was not tested.
