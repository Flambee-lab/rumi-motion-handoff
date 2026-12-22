# Integration guide

## Onboarding

Start with [the HTML entry point](../onboarding-flow/index.html). Preserve its classic script order when running the reference. In the [onboarding directory](../onboarding-flow/onboarding/), follow these boundaries when adapting it to the app.

| File | Responsibility |
| --- | --- |
| flow.js | Screen navigation, phone validation, simulated verification, location and demo keyboards |
| motion.js | Frame clock, welcome choreography, background selection and reduced motion |
| orb.js | WebGL rendering of the welcome and voice orb |
| home.js | Text reveal, message actions and reversible voice transition |
| session.js | Demo state saved within the current tab |
| style.css | Layout, motion curves, keyframes and visual states |

Use the app's own authentication, input, consent, chat, audio and persistence layers. The reference uses a 402 × 874 design surface and a simulated keyboard. The gradient speed control is a presentation aid. Use 1× for design review.

## Avatar

The [lab controller](../ai-avatar/lab.js) handles controls and audio playback. The [animation module](../ai-avatar/motion.js) drives the shader in renderer.js. The flow has a separate orb implementation. Use the lab to evaluate voice behaviors independently.

Example for a page served at the repository root, with a canvas element and a module script.

```js
import { animation } from './ai-avatar/motion.js'

const avatar = animation(document.querySelector('canvas'))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
avatar.select('04o', reduced.matches)
let last
let frame
function tick(now) {
  const dt = last == null ? 0 : Math.min((now - last) / 1000, 0.08)
  last = now
  avatar.draw(reduced.matches ? 0 : dt)
  frame = requestAnimationFrame(tick)
}
frame = requestAnimationFrame(tick)
// On unmount, call cancelAnimationFrame(frame).
```

Use v2 for idle, 04o for listening dots and 03i for speaking with an outer reflection. The full option list is in lab.js. Pass a normalized signal with rms, bass, mid, high and pitch as the second argument to draw for live amplitude and band response. See [response.js](../ai-avatar/response.js) for Web Audio analysis. With no signal the demo uses synthetic envelopes. The greeting edit in lab.js is specific to jessica.mp3. Review it when replacing that clip.

## Acceptance checks

1. Open both routes over HTTP and check for missing fonts, icons and modules.
2. Submit empty inputs and verify the inline errors. Try a wrong code before autofill.
3. Complete the flow and switch between chat and voice. Refresh in each state.
4. Change gradient speed while the screen is visible and check that the UI timing stays constant.
5. Exercise all three avatar states, pause, resume and check reduced motion.
