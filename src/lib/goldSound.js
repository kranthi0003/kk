// The sounds of the Gold page (#/gold): a coin landing, and an anklet's bells for
// the silver. Made on the spot from a few bell-like tones, and off unless the
// visitor turns them on.
let ctx = null

// `partials` are its tones: how high above the note, how loud, and how long.
function ring(note, partials, loud, delay) {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    const at = ctx.currentTime + delay
    for (const [ratio, part, length] of partials) {
      const tone = ctx.createOscillator()
      const gain = ctx.createGain()
      tone.frequency.value = note * ratio
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(part * loud, at + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
      tone.connect(gain).connect(ctx.destination)
      tone.start(at)
      tone.stop(at + length + 0.02)
    }
  } catch { /* no sound here: nothing else depends on it */ }
}

const COIN = [[1, 0.5, 0.5], [1.48, 0.34, 0.36], [2.11, 0.2, 0.22], [2.96, 0.1, 0.13]]
const BELL = [[1, 0.5, 0.17], [1.53, 0.36, 0.12], [2.24, 0.2, 0.07]]

// `step` moves the note up a little, so a run of coins climbs.
export const ting = (step = 0, delay = 0) => ring(2200 * 2 ** ([0, 2, 4, 7, 9][step % 5] / 12), COIN, 0.07, delay)
export const chime = () => [0, 1, 2, 3, 4].forEach((n) => ting(n, n * 0.085))
// A few small bells a moment apart, never quite the same twice.
export const jingle = (loud = 1) => [0, 1, 2].forEach((n) => ring(3300 + Math.random() * 2300, BELL, 0.04 * loud * (0.5 + Math.random() / 2), n * 0.022 + Math.random() * 0.03))
