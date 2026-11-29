# Immersive Studio and Audio

## Objective

The presentation layer recreates the atmosphere of a
television quiz show.

It remains separate from the authoritative game engine.

## Rendering Stack

- Three.js
- React Three Fiber
- Drei
- Motion
- Tailwind CSS

## Studio Components

The studio includes:

- Electronic player desks.
- Three-dimensional avatars.
- Main LED question display.
- Dynamic spotlights and stage lighting.
- Automatic camera direction.
- Competitive victory podium.
- Adaptive rendering quality.

## Camera Direction

Camera selection depends on the current game phase.

The presentation supports general studio views,
active contestant focus, finalist views and victory shots.

Wide-screen gameplay keeps the studio visible while
placing controls alongside the scene.

The active player's answer panel expands when needed.

Smartphone layouts prioritize readable questions and
accessible touch controls.

## Audio

The audio director coordinates sound effects and
multilingual presenter announcements.

Speech synthesis uses the browser's available voices.

Voice availability and quality depend on the device,
operating system and browser.

Audio activation may require a user interaction.

Live gameplay does not use paid AI voice generation.

## Performance and Accessibility

The studio supports adaptive quality settings to reduce
rendering load on slower devices.

Reduced-motion preferences are respected by relevant
animation and camera components.

A lightweight presentation mode is available.

Physical television, casting and VR compatibility require
additional platform-specific testing.
