# Exercise art

Technique illustrations bundled with the app, one set per catalog exercise, shown in the
exercise details and in the workout carousel. Files are `<exerciseId>-<frame>.png`
(1 to 3 frames, in order). They are white line art on a transparent background; the app
tints them with the theme's text colour and crossfades between frames (the last frame
stays still when Reduce Motion is on).

## Sources

All artwork is licensed under the **Creative Commons Attribution-ShareAlike 4.0
International** licence (CC BY-SA 4.0): https://creativecommons.org/licenses/by-sa/4.0/

- **Workout Guide** by **Bryl Lim** (https://github.com/bryllim/workout-guide), built on
  Everkinetic. Used for most exercises (first and last frame).
- **Everkinetic** by **Greg Priday** (https://github.com/everkinetic/data, based on
  http://everkinetic.com). Used where Workout Guide has no drawing for the exact movement and
  equipment: barbell-curl, box-squat, dumbbell-pullover, incline-dumbbell-fly, jm-press, lunge,
  machine-crunch, machine-curl, machine-decline-chest-press, machine-triceps-extension,
  preacher-curl, standing-leg-curl, zottman-curl.
- **Open Exercise Art** by **Alex Mollard** (https://github.com/AlexMollard/Open-Exercise-Art).
  Used for smith-shoulder-press (one still frame).

Changes made here: resized to at most 320 px; Workout Guide reduced to its first and last
frame; Everkinetic drawings converted from black lines on white to white lines on a
transparent background; files renamed after the app's exercise ids. These adapted images are
shared under the same CC BY-SA 4.0 licence.

The app credits them in Perfil › Ayuda y soporte.

## Approximate matches

No source has a drawing of these exact movements, so they use the closest one:
bayesian-curl (cable curl), chest-supported-row and seal-row (machine chest-supported row),
glute-ham-raise (Nordic hamstring curl), horizontal-leg-press (leg press),
low-to-high-cable-fly (incline cable fly), machine-crunch (seated cable crunch),
machine-hip-thrust (Smith machine hip thrust), machine-lat-pulldown (cable lat pulldown),
pendulum-squat (hack squat), pronated-grip-machine-row (machine row), single-arm-pushdown
(two-arm pushdown), single-leg-hip-thrust (single-leg glute bridge), smith-calf-raise
(machine standing calf raise), stiff-leg-deadlift (Romanian deadlift), tibialis-raise
(calf raise).

## Adding or changing art

1. Check the licence allows using it in this app, and add its source above.
2. Save white line art on a transparent background as `<exerciseId>-1.png`, `-2.png`…
3. List the files in `src/features/exercises/exercise-art.ts`.

`exercise-art.test.ts` fails if a catalog exercise has no art or a file is missing.
