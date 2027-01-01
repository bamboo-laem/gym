# Design decisions

What the user has approved, so that nobody opens it again. The pictures and prototypes named here are kept outside the public repository.

## Decided

- **Themes can be changed.** Three to start: Sage, Slate blue and Dusty rose (pictures 13, 14 and 15). The user loves all three.
  Each keeps to one color family, with a soft step in brightness. Values are in `prototypes/looks-3/colors.js` (`calm`).
- **Dark and modern.** Rejected: opposite colors side by side, and a very bright block on near-black ("too offensive to the eye").
- **Weight and reps are chosen on wheels.** The step can be changed, and exact numbers can be typed.
- **Volume** is the exercise's total for the workout, shown against last time. Single sets matter less.
- **Progress needs its own view,** separate from volume: did weight or reps improve? A line chart or similar, not bars.
- **Progress opens on the strength line** (picture P): estimated one-rep strength per workout, with its trend and uncertainty.
- **The second Progress tab is "Weight and reps"**: one weight at a time, reps climbing to 12, next goal as a hollow dot, recent workouts below (`prototypes/progress/tabs.js`). The first tab is "Strength". Q1 to Q4 and R are dropped. The weight is picked on a **staircase** (option B): each step is a weight that fills to 12 reps, and it swipes sideways to every lighter or heavier weight (`stairs.js`).
- Each gym and machine keeps its own history. Two workouts in one day stay separate.

- **Friendly but neat, not bulky**: PT Root UI in regular and medium only, thin equipment drawings, plain sentences, soft groups, tight rows (`prototypes/pickers/neat.js`).
- **Progress opens on a list** of every exercise with its shape, its estimated max, and Rising, Steady, Falling or Too early (1 January 2027, `prototypes/logging/ideas-1-4.png`). Tapping one opens its charts, which say how certain that is.
- **Last time's sets are buttons** that copy their weight and reps to the wheels.
- **On a kg machine the wheel stops at its known weights**: those used on it, and between them those shared by other machines of that gym. Where a weight could be missing, it goes in plain steps. Choosing a step under ⋯ turns this off.
- **Messages** show above the tabs, or below the head while logging, so that they never cover a button that is needed.
- **Starting**: pick the gym (last one first), pick the exercise (recent first, muscles, search, add new), pick the machine only when that gym has more than one.
- **Logging is B1, the stairs** (1 January 2027, `prototypes/logging/stairs-B1-B2.png`), in place of layout J: each set of today climbs from the one before, last time's sets are dashed steps with their weight and reps, and a row below keeps all of those in view.
- **The logging screen stays clean**: only what every set needs. Fixing a set, weight steps and the machine are behind ⋯. Next is a button at the top, away from Save set. A tap on the chosen number types it. Anything that can be tapped looks like it.

## Built, but not shown to the user as a picture first

- Week, History, Settings, the online backup, the first screen of a new user, and the app icon (a placeholder).
- The body weight drawing.

