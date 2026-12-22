# Motion reference

Values below reflect the shipped prototype at 1×. Timings are in seconds.

| Onboarding screen | Background |
| --- | --- |
| Welcome | Ambient |
| Phone and verification | Parent |
| City and state | Child |
| Home and text chat | Chat |
| Voice conversation | Ambient |

[Background integration](../backgrounds/v5.1/README.md) uses a 1.35 s crossfade between variants. Closing voice returns to Chat.

## Welcome

The orb appears first. At 1.23 s the title and copy rise together by 13 px while the orb rises 24 px. All three use cubic-bezier(.33,.40,.33,1) over 1.08 s. At 2.31 s the button starts a 0.69 s opacity fade in place. The entrance finishes at 3 s. After another 3.5 s, overlapping mint, rose and gold lights pulse inside the word Rumi on a 12 s cycle.

## Feedback and conversation

- Error text fades in over 0.28 s. The phone error expands the space above the legal text over 0.36 s. Keep the primary action anchored.
- The greeting begins with a 1.6 s typing indicator. Each paragraph uses a 1 s masked reveal with overlapping line starts.
- Voice opens over 2.32 s and closes over 1.61 s. Reverse from the current progress when interrupted.
- Avatar Lab blends poses over 0.86 s. It samples trail history in time to avoid tying trail length to display frame rate.

Preserve reduced motion behavior when adapting the reference. Keep the final state legible without requiring animation.
