/**
 * Single source of truth for JS-driven (GSAP) motion timings, in milliseconds.
 * The matching --motion-* custom properties in styles/base.css serve CSS
 * transitions. Keep both lists aligned when tuning.
 */
export const MOTION = {
  intro: 520,
  introStagger: 55,
  introShift: 24,
  focusDelay: 860,
  enter: 240,
  panelEnter: 260,
  staggerItem: 55,
  press: 90,
  exit: 140,
  reveal: 520,
  routeShutter: 500,
} as const
