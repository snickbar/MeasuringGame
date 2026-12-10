# Elephant and mouse choice animation v3

Replaces the mixed four-legged/upright choice drawings with a consistent upright model for each character. Each character has seven held poses, four drawn connecting frames into each of six gestures, and a neutral blink: 32 frames in total. The idle also plays a gentle drawn relaxation gesture. The character identities, colors, and choice reactions are retained.

The game no longer scales the whole sprite according to estimated skull widths. The source sheets use one physical model; build.py applies one fixed scale per sheet based on planted feet, and aligns the resized opaque soles to an integer baseline. Feet remain within about 1% of the same breadth across all drawings. Moving ears, hands, or the trunk never control size. Runtime changes only the atlas frame and a small rotation.

The magnifying glass rises through the elephant's focus frames instead of appearing at eye height. The Which Is Bigger/Survival/Daily result rigs also retain body size during their hops; only the decorative shadows and particles can scale.

Original image-generation sheets and prompts are retained here. PNG extraction and registration do not synthesize new poses. To rebuild, run build.py with an optional checkout root as its first argument. Only the two choice-v3.webp atlases ship; choice-v2.webp is retained in source and excluded by production-files.cjs. The new runtime art is approximately 0.24 MiB larger than the retired pair.

Checks: verify-wb-pose-motion.mjs, verify-wb-pose-motion-browser.cjs (real decoded feet across all 64 frames, choice/lock interaction, interruption, idle, reduced motion, navigation), verify-which-bigger-summary-browser.cjs, frame and keypad feedback checks, phone layout checks, and production/size audits.
