# 5. Back up online by comparing

A file made by hand is forgotten, and a phone can be lost. A backup has to run by itself.

**Decision.** The phone stays the place where workouts live. The app remembers what it last saw online, compares, and sends what differs. The server keeps records of text and does not read them. It takes a change only if that phone had seen the newest version, and otherwise sends the newer one back for the app to merge. A workout travels together with its sets.

- Whoever changed something wins, set by set. A change wins over a deletion.
- A workout is deleted online only if the user deleted it. One that is merely gone from the phone is brought back.
- Before something is deleted here because another device did so, a safety copy is made.
- The phone is changed first and the notes about the server after. If the app closes in between, the next run ends the same.
- People sign in with a code sent by email. There is no password to lose or leak.

**What follows.** An upload can be repeated safely. Gyms, exercises and machines are never deleted online, so no set can point at nothing. After restoring a backup file, a gym that is not in it comes back. Whoever runs the server can read the backups, and the app says so.

**Turned down.** Merging on the server, as two places would then have to agree on the rules. Sending the whole backup file each time, as the last phone would undo the others. A key that only the user has, as losing it loses the backup.
