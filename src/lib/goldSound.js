// The sound of a coin landing, for the gold album (#/gold). Made on the spot
// from a few bell-like tones, and off unless the visitor turns it on.
let ctx = null

const PARTIALS = [[1, 0.5, 0.5], [1.48, 0.34, 0.36], [2.11, 0.2, 0.22], [2.96, 0.1, 0.13]]

// `step` moves the note up a little, so a run of coins climbs.
export function ting(step = 0, delay = 0) {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    const at = ctx.currentTime + delay
    const note = 2200 * 2 ** ([0, 2, 4, 7, 9][step % 5] / 12)
    for (const [ratio, loud, length] of PARTIALS) {
      const tone = ctx.createOscillator()
      const gain = ctx.createGain()
      tone.frequency.value = note * ratio
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(loud * 0.07, at + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
      tone.connect(gain).connect(ctx.destination)
      tone.start(at)
      tone.stop(at + length + 0.02)
    }
  } catch { /* no sound here: nothing else depends on it */ }
}

export const chime = () => [0, 1, 2, 3, 4].forEach((n) => ting(n, n * 0.085))
