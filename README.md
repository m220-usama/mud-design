# MUD Design - Shallow Foundations V1

Static site (plain HTML/CSS/JS, no build step, no dependencies). Open `index.html`, or serve the
folder with `python3 -m http.server 8000`.

## What V1 does
Three footing types on one shared computation graph:

- Strip footing (per metre)
- Isolated square footing
- Isolated rectangular footing

Every formula, limit and minimum follows the shallow foundations design method the project is
built on. Nothing is taken from another code or from general practice.

## Screens
1. Footing area (plan size, P.C. and R.C.)
2. Depth from moment
3. Shear check, including the increase-depth-and-recheck loop
4. Punching check (isolated types only)
5. Reinforcement (steel per direction, minimum, bars per metre)
6. Summary (dimensions, pressures, checks, reinforcement)

## Deliberately out of V1
Combined footings, property-line footings, strap beams, rafts, pile caps and deep foundations.
Development length, bond, hook, lap and anchorage checks are not part of the method and are not
computed.

## Fixed conventions
- gamma_c = 1.5, cover = 70 mm
- P_UL = 1.5 x P_w
- C1 = 5.0 and J = 0.826 as the method prints them; both are editable inputs
- Shear critical section at d/2 from the face. Where the method's recheck step and its worked
  examples disagree, the app follows the worked examples and says so on screen
- Bar selection is an app convention (smallest diameter meeting the minimum diameter and the
  5 to 10 bars per metre limits); the diameter can be chosen manually
- Plan size is computed and then editable, because the method rounds plan sizes by hand

## URL parameters (used for review screenshots)
`?type=strip|square|rect`, `&view=all` to stack every screen, `&step=N`, plus any input key
(`Pw`, `qall`, `a`, `b`, `bw`, `Fcu`, `Fy`, `tpc`, `C1`, `J`, `dia`, `BpcOv`, `LpcOv`).
