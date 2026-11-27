# My Room in 3D — Interactive Diorama

An interactive isometric 3D bedroom diorama built with **Three.js**, **GSAP**, **Tweakpane**, and **Vite**, inspired by [brunosimon/my-room-in-3d](https://github.com/brunosimon/my-room-in-3d) and faithfully modelled from a real bedroom.

## Run Locally

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Features

- **Camera Views**: Smooth spherical transitions between `Overview`, `Bed`, `TV & Clock`, `Wardrobe & Door`, and `Ceiling`, plus drag orbit, right-drag pan, and scroll zoom.
- **Lighting Moods & Toggles**: Switch between `Cozy`, `Day`, and `Cinema` lighting presets, toggle camera-facing `Cutaway` walls and the POP `Ceiling`, or open `Studio` (Tweakpane) controls.
- **Interactive Details**:
  - Smart TV with 4 selectable animated channels (`Cosmic Lounge`, `Bouncing Logo`, `Retro Sunset`, `Standby Off`)
  - Working real-time analog wall clock
  - Toggleable steel almirah, built-in honey wooden wardrobe door, and bedroom door
  - Clothes iron resting on the mahogany headboard shelf (click to rotate)
  - Flowing dual-color window curtains with toggleable breeze animation
  - Wall-mounted speaker with chime feedback, toggleable LED wall bulb, and motorized ceiling fan below the POP rosette medallion
- **Post-Processing**: `EffectComposer` with `GTAOPass`, selective `UnrealBloomPass`, and custom GLSL color-grading and vignette shaders.
