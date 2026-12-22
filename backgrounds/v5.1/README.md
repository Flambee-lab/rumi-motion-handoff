# Backgrounds V5.1

Load rumi-backgrounds.js as a classic script. Mount one instance per screen surface in a dedicated absolutely positioned container behind the UI. Scale the entire 402 × 874 surface together. Hide any previous grain and background while active.

```js
const collection = window.RumiBackgrounds['5.1']
const background = collection.mount(host, 'Ambient')
// From the app frame loop, in seconds
background.render(elapsedSeconds, deltaSeconds, reduceMotion)
// On navigation
background.set('Chat', 1.35)
```

Use continuous elapsed time without wrapping. Freeze it and pass zero delta on pause. Reset both clocks to zero on restart. Speed changes scale the elapsed time increment only. The real frame delta drives the crossfade. Repeating the same variant preserves phase.

Use collection.names for supported variants. Calling setEnabled(false) releases the layers. Re-enable with setEnabled(true) and render the current time. Call destroy() on unmount. Reduced motion uses a static composition. The CSS fallback retains the layer paths without WebGL deformation or color evolution.

Keep this version intact and use a separate directory and registry key for future releases.
