import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../../lib/gsap'
import { startGust } from '../../lib/intro'
import { loadSheet } from './leafArt'
import { createLeafRain, RAIN_TIME } from './leafRain'
import { LEAVES, NAME, POT_AND_STEM, POT_LINE, STEM_LINE, VIEW_BOX } from './logoPaths'
import styles from './Preloader.module.css'
import { createWindSweep, REVEAL_TIME, SWEEP_TIME } from './windSweep'

// Never keep a visitor waiting longer than this, however slow the connection.
const MAX_WAIT = 4000

// Every drawn line counts as this long. Keep it large: GSAP rounds strokeDashoffset to
// whole pixels, so a length of 1 would jump from hidden to drawn with nothing between.
const LINE_LENGTH = 1000

// The name appears like rain landing on water: each drop uncovers the letters around
// it, until they meet. Spots are in logo units; `at` is seconds after the first drop.
const DROPS = [
  { x: 205, y: 255, at: 0 },
  { x: 455, y: 262, at: 0.13 },
  { x: 40, y: 262, at: 0.25 },
  { x: 322, y: 250, at: 0.36 },
  { x: 528, y: 255, at: 0.46 },
  { x: 118, y: 270, at: 0.55 },
  { x: 392, y: 272, at: 0.62 },
  { x: 262, y: 262, at: 0.68 },
]
const FIRST_DROP = 1.6
const DROP_SIZE = 115 // how far each one uncovers, enough to meet its neighbours

// How fast the logo and leaves are drawn. 1 takes about 3.3 seconds; higher is quicker.
const DRAW_SPEED = 1.48

// The leaves start together with the logo if their drawings arrive this soon, in ms.
// Otherwise the logo starts alone and they follow.
const HEAD_START = 500

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Resolves once fonts, styles and images on the page are in.
function pageReady() {
  const loaded = new Promise((resolve) => {
    if (document.readyState === 'complete') resolve()
    else window.addEventListener('load', resolve, { once: true })
  })
  return Promise.race([Promise.all([loaded, document.fonts.ready]), wait(MAX_WAIT)])
}

// Green sheet: the logo draws itself among the leaves, then the wind sweeps it all away.
// Calls onReveal when the page can be seen, and onDone once the last leaf has gone.
export default function Preloader({ onReveal, onDone }) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const logoRef = useRef(null)

  useLayoutEffect(() => {
    let cancelled = false
    let frame

    // The browser is still busy while the page loads. If a frame runs late, carry on from
    // where the drawing was instead of skipping ahead to catch up.
    gsap.ticker.lagSmoothing(50, 16)

    const ctx = gsap.context((self) => {
      const q = gsap.utils.selector(rootRef)

      let sheet // the drawings of leaves, or null if they couldn't be loaded
      let rain
      let sweep
      const clock = { time: 0 }
      const draw = () => {
        rain.draw(clock.time)
        sweep.prepare(clock.time / RAIN_TIME)
      }
      const newSweep = () => createWindSweep(canvasRef.current, logoRef.current, rain.getPieces(), sheet)
      const redraw = () => {
        if (!rain) return
        rain.resize(clock.time)
        sweep = newSweep()
      }
      window.addEventListener('resize', redraw)

      self.add('growLeaves', (drawings) => {
        sheet = drawings
        rain = createLeafRain(canvasRef.current, logoRef.current, sheet)
        sweep = newSweep()
        const duration = sheet ? RAIN_TIME / DRAW_SPEED : 0
        return gsap.to(clock, { time: RAIN_TIME, duration, ease: 'none', onUpdate: draw })
      })

      const intro = gsap
        .timeline({ paused: true })
        .from(q('[data-line="pot"]'), { strokeDashoffset: LINE_LENGTH, duration: 1.8, ease: 'power2.inOut' }, 0)
        .from(q('[data-line="stem"]'), { strokeDashoffset: LINE_LENGTH, duration: 0.9, ease: 'power2.out' }, 1.3)
        .from(
          q('[data-leaf]'),
          {
            scale: 0,
            svgOrigin: (i, leaf) => leaf.dataset.leaf, // grow from where it joins the stem
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.2,
          },
          1.7,
        )
        .from(
          q('[data-drop]'),
          { attr: { r: 0 }, duration: 0.9, ease: 'power1.out', stagger: (i) => DROPS[i].at },
          FIRST_DROP,
        )
        .to({}, { duration: 0.2 * DRAW_SPEED }) // a beat to read it, the same at any speed

      self.add('sweep', () => {
        // From here the canvas draws everything, the logo and the green included.
        window.removeEventListener('resize', redraw)
        const wind = { time: 0 }
        const blow = () => {
          if (!cancelled) sweep.draw(wind.time) // clean-up rewinds the wind; don't draw that
        }
        blow()
        startGust(sweep.edgeX, gsap.ticker.time)
        rootRef.current.classList.add(styles.sweeping)
        gsap
          .timeline({ onComplete: onDone })
          .to(wind, { time: SWEEP_TIME, duration: SWEEP_TIME, ease: 'none', onUpdate: blow })
          .call(onReveal, null, REVEAL_TIME)
      })

      const drawings = Promise.race([loadSheet(), wait(MAX_WAIT).then(() => null)])
      const leavesGrown = drawings.then((found) => !cancelled && self.growLeaves(found))

      // Start once the empty green sheet has been painted.
      Promise.race([drawings, wait(HEAD_START)]).then(() => {
        if (cancelled) return
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => intro.timeScale(DRAW_SPEED).play())
        })
      })

      Promise.all([intro.then(), leavesGrown, pageReady()]).then(() => {
        if (!cancelled) self.sweep()
      })

      return () => window.removeEventListener('resize', redraw)
    }, rootRef)

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      ctx.revert()
    }
  }, [onReveal, onDone])

  return (
    <div className={styles.sheet} ref={rootRef} aria-hidden="true">
      <canvas className={styles.leaves} ref={canvasRef} />
      <svg className={styles.logo} viewBox={VIEW_BOX} ref={logoRef}>
        <defs>
          <mask id="preloader-mark" maskUnits="userSpaceOnUse" x="170" y="-10" width="220" height="220">
            <g fill="none" stroke="#fff" strokeWidth="20" strokeDasharray={LINE_LENGTH}>
              <path data-line="pot" d={POT_LINE} pathLength={LINE_LENGTH} />
              <path data-line="stem" d={STEM_LINE} pathLength={LINE_LENGTH} />
            </g>
          </mask>
          <radialGradient id="preloader-drop">
            <stop offset="0.75" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="preloader-name" maskUnits="userSpaceOnUse" x="-5" y="200" width="570" height="135">
            {DROPS.map(({ x, y }) => (
              <circle key={x} data-drop cx={x} cy={y} r={DROP_SIZE} fill="url(#preloader-drop)" />
            ))}
          </mask>
        </defs>
        <g className={styles.mark}>
          <path d={POT_AND_STEM} mask="url(#preloader-mark)" />
          {LEAVES.map(({ d, base }) => (
            <path key={base} d={d} data-leaf={base} />
          ))}
        </g>
        <g className={styles.name} mask="url(#preloader-name)">
          {NAME.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>
    </div>
  )
}
