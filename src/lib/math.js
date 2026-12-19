export const lerp = (a, b, t) => a + (b - a) * t
export const clamp01 = (t) => Math.min(1, Math.max(0, t))
