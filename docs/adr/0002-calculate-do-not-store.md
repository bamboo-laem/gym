# 2. Totals and records are calculated, never stored

Totals, best sets, estimates, trends and weekly counts all follow from the sets.

**Decision.** Only what the user typed is saved. Everything else is calculated when a screen needs it, in `src/domain`.

**What follows.** Correcting an old set corrects everything at once, and no saved number can be wrong. To stay fast, screens load only the sets they show: one station, one workout, or everything since a day.
