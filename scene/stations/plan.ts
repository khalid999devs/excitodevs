// Where everything stands at each stop, for wide screens and for tall phone screens.
// x and y are fractions of the screen. Dot radius is a fraction of the height (wide) or width (tall).
// The moon radius is relative to its size in the opening, and at the end it sits where the logo has it. Mood is the light of the stop's own world.
export type Pose = {
  dot: [number, number, number]
  moon: [number, number, number, number]
  at: [number, number]
  mood: [number, number, number, number]
  icon?: boolean
}

const NIGHT: Pose['mood'] = [1, 0.91, 0.79, 0.35]

export const WIDE: (Pose | null)[] = [
  null,
  { dot: [0.6, 0.85, 0.05], moon: [0.86, 0.17, 0.82, 0.3], at: [0.68, 0.47], mood: NIGHT },
  { dot: [0.465, 0.86, 0.045], moon: [0.9, 0.16, 0.82, 0.42], at: [0.29, 0.52], mood: [1, 0.72, 0.28, 0.9] },
  { dot: [0.6, 0.84, 0.048], moon: [0.86, 0.15, 0.82, 0.52], at: [0.72, 0.5], mood: [0.92, 0.55, 0.38, 0.85] },
  { dot: [0.6, 0.86, 0.048], moon: [0.88, 0.15, 0.82, 0.6], at: [0.69, 0.46], mood: [1, 0.84, 0.3, 0.7] },
  { dot: [0.905, 0.84, 0.05], moon: [0.86, 0.16, 0.82, 0.68], at: [0.73, 0.49], mood: [1, 0.86, 0.7, 0.75] },
  { dot: [0.5, 0.9, 0.045], moon: [0.86, 0.15, 0.9, 0.74], at: [0.5, 0.5], mood: [1, 0.9, 0.78, 0.4] },
  { dot: [0.915, 0.86, 0.048], moon: [0.85, 0.2, 1.1, 0.76], at: [0.76, 0.42], mood: [1, 0.93, 0.82, 0.55] },
  { dot: [0.085, 0.84, 0.05], moon: [0.88, 0.16, 0.9, 1], at: [0.28, 0.5], mood: [1, 0.6, 0.36, 0.8] },
  { dot: [0.93, 0.84, 0.05], moon: [0.87, 0.16, 0.9, 1], at: [0.79, 0.5], mood: [1, 0.8, 0.62, 0.55] },
  { dot: [0.5, 1.15, 0.3], moon: [0.5, 0.71, 1, 1], at: [0.5, 0.8], mood: [1, 0.91, 0.79, 0.2], icon: true },
]

export const TALL: (Pose | null)[] = [
  null,
  { dot: [0.86, 0.47, 0.065], moon: [0.14, 0.105, 0.8, 0.3], at: [0.5, 0.32], mood: NIGHT },
  { dot: [0.86, 0.48, 0.065], moon: [0.14, 0.105, 0.8, 0.42], at: [0.5, 0.32], mood: [1, 0.72, 0.28, 0.9] },
  { dot: [0.87, 0.48, 0.062], moon: [0.14, 0.105, 0.8, 0.52], at: [0.5, 0.31], mood: [0.92, 0.55, 0.38, 0.85] },
  { dot: [0.87, 0.47, 0.062], moon: [0.14, 0.105, 0.8, 0.6], at: [0.5, 0.31], mood: [1, 0.84, 0.3, 0.7] },
  { dot: [0.86, 0.47, 0.065], moon: [0.14, 0.105, 0.8, 0.68], at: [0.5, 0.3], mood: [1, 0.86, 0.7, 0.75] },
  { dot: [0.5, 0.46, 0.07], moon: [0.14, 0.105, 0.85, 0.74], at: [0.5, 0.29], mood: [1, 0.9, 0.78, 0.4] },
  { dot: [0.86, 0.47, 0.062], moon: [0.14, 0.105, 1, 0.76], at: [0.5, 0.31], mood: [1, 0.93, 0.82, 0.55] },
  { dot: [0.86, 0.47, 0.065], moon: [0.14, 0.105, 0.85, 1], at: [0.5, 0.32], mood: [1, 0.6, 0.36, 0.8] },
  { dot: [0.86, 0.5, 0.06], moon: [0.14, 0.105, 0.85, 1], at: [0.5, 0.3], mood: [1, 0.8, 0.62, 0.55] },
  { dot: [0.5, 1.12, 0.5], moon: [0.72, 0.68, 1, 1], at: [0.5, 0.8], mood: [1, 0.91, 0.79, 0.2], icon: true },
]

// The camera flies this far between two stops, and stands this far from what it shows.
export const LEG = 50
export const D = 18
export const ENTRY = 0.965
