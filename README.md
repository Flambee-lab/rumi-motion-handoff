# Rumi motion handoff

Engineering references for the onboarding experience and the voice avatar. Start with the live demos, then use the source links to inspect the behavior.

| Experience | Live demo | Source |
| --- | --- | --- |
| Onboarding V2 002 | [Walk through the flow](https://rumi-voice-demo-v2-002.vercel.app/) | [HTML and scripts](onboarding-flow/) |
| Avatar Lab | [Compare idle, listening and speaking](https://rumi-avatar-lab.vercel.app/) | [WebGL and audio modules](ai-avatar/) |
| Backgrounds V5.1 | Included in the flow | [Engine and configurations](backgrounds/v5.1/) |

## Run locally

From the repository root, start a static server with Python 3. No build, package installation or API credentials are required.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

- [Onboarding](http://127.0.0.1:8080/onboarding-flow/) – use the suggested phone number, wait for autofill, then enter a location or choose Skip. Tap the waveform to open voice mode. Restart with the curved arrow.
- [Avatar Lab](http://127.0.0.1:8080/ai-avatar/) – choose a state and a motion option. Interact with the controls to enable audio playback. Use a browser with WebGL 2 and Web Audio.

Keep the root directory structure intact. The flow loads the shared backgrounds from a sibling folder. The avatar uses ES modules and fetches a local audio sample over HTTP.

## Scope

These are interactive prototypes. SMS, verification, assistant replies and voice controls in the flow are simulated. Use test data only. The flow stores progress in browser session storage for refresh. The lab includes sample audio and alternative motion studies. Assets and variants may change as design review continues.

- [Integration guide](documentation/integration-guide.md)
- [Motion timings and screen mapping](documentation/motion-guidelines.md)
- [Version history](documentation/changelog.md)

Font and phone validation library license files are included alongside the assets.
