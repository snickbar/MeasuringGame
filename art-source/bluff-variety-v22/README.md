# Bluff reaction variety v22

The current raccoon now has seven distinct result gestures: grin/fist pump for
everyone fooled, shrug/head scratch/notebook check for mixed votes, and
caught/facepalm for nobody fooled. Existing reactions and their art are retained.

Four new transparent strips were generated with the built-in image generator,
using `art-source/mascot-polish-v9/references/bluffrefined.png` as the identity
reference. Original PNGs and prompts stay here and do not ship. The facepalm
background was removed in a separate image-generator edit.

`build.py` produces the single 16-cell, 256px runtime WebP. Head, neck and feet
are registered to the original canvas before packing. Blink frames reuse the
endpoint outside the eye region, so the notebook, hands and planted feet never
change during blinking. Playback uses connecting drawings and existing local
idle motion; it never fits or scales a character between frames.

Only the selected new gesture loads the additional bank. The original neutral
and three original result gestures stay on their original banks. The bank is
232,056 bytes; `registration.json` records its size and landmarks. No original
source PNG ships in the app. The idle renderer reuses decoded body pixels as
well, preventing WebP rounding from making a blink flicker below the face.

The reaction picker uses a separate shuffle bag for each outcome, exhausts the
choices before reshuffling, avoids immediate repeats at bag boundaries, and
remembers one choice per game/round so redraws do not change the gesture.
