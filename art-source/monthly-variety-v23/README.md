# Monthly squirrel variety v23

Nine round-result choices: two pleased gestures, two cheers, three puzzled
gestures and two deflated gestures. The original four reactions are retained;
only five missing gestures need new artwork. The single additional 20-cell WebP
is 274,512 bytes. Original PNGs, prompts, registration and this review stay in
source and do not ship.

The built-in image generator used the approved squirrel reference sheet to draw
four frames for each new gesture: partial gesture, endpoint, matching blink,
and neutral start. All new drawings are empty-handed. `build.py` registers the
cream muzzle, neck and planted feet to the current 256px artwork. Blinks retain
the endpoint's body pixels. The live renderer also copies decoded body pixels
to prevent compression rounding flicker.

Pleased, cheer and deflated variants retain their original acorn motion, then
enter a new gesture after it has landed. Puzzled alternatives release their
held acorn exactly when the existing drop starts (1.04 seconds). No follow-up
ever returns to an acorn-holding drawing. Final summaries retain their current
held-acorn poses. Each round uses a stable shuffle-bag choice; replays get new
choices without changing saved progress, rewards, guesses or gameplay.
