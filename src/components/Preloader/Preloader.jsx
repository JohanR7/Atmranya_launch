import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../../lib/gsap'
import { createLeafRain, RAIN_TIME } from './leafRain'
import { LEAVES, NAME, POT_AND_STEM, POT_LINE, STEM_LINE, TAGLINE, VIEW_BOX } from './logoPaths'
import styles from './Preloader.module.css'
import { createWindSweep, REVEAL_TIME, SWEEP_TIME } from './windSweep'

// Never keep a visitor waiting longer than this, however slow the connection.
const MAX_WAIT = 4000

// Every drawn line counts as this long. Keep it large: GSAP rounds strokeDashoffset to
// whole pixels, so a length of 1 would jump from hidden to drawn with nothing between.
const LINE_LENGTH = 1000

// How fast the logo and leaves are drawn. 1 takes about 3.3 seconds; higher is quicker.
const DRAW_SPEED = 1.48

// Resolves once fonts, styles and images on the page are in.
function pageReady() {
  const loaded = new Promise((resolve) => {
    if (document.readyState === 'complete') resolve()
    else window.addEventListener('load', resolve, { once: true })
  })
  const timeout = new Promise((resolve) => setTimeout(resolve, MAX_WAIT))
  return Promise.race([Promise.all([loaded, document.fonts.ready]), timeout])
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

      const rain = createLeafRain(canvasRef.current, logoRef.current)
      const newSweep = () => createWindSweep(canvasRef.current, logoRef.current, rain.getLeaves())
      let sweep = newSweep()
      const clock = { time: 0 }
      const draw = () => {
        rain.draw(clock.time)
        sweep.prepare(clock.time / RAIN_TIME)
      }
      const redraw = () => {
        rain.resize(clock.time)
        sweep = newSweep()
      }
      window.addEventListener('resize', redraw)

      const intro = gsap
        .timeline({ paused: true })
        .to(clock, { time: RAIN_TIME, duration: RAIN_TIME, ease: 'none', onUpdate: draw }, 0)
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
        .from(q('[data-letter]'), { y: 125, duration: 0.5, ease: 'power3.out', stagger: 0.025 }, 2.4)
        .from(q('[data-tagline]'), { scaleX: 0, duration: 0.35, ease: 'power2.inOut' }, 2.65)
        .to({}, { duration: 0.2 * DRAW_SPEED }) // a beat to read it, the same at any speed

      self.add('sweep', () => {
        // From here the canvas draws everything, the logo and the green included.
        window.removeEventListener('resize', redraw)
        const wind = { time: 0 }
        const blow = () => {
          if (!cancelled) sweep.draw(wind.time) // clean-up rewinds the wind; don't draw that
        }
        blow()
        rootRef.current.classList.add(styles.sweeping)
        gsap
          .timeline({ onComplete: onDone })
          .to(wind, { time: SWEEP_TIME, duration: SWEEP_TIME, ease: 'none', onUpdate: blow })
          .call(onReveal, null, REVEAL_TIME)
      })

      // Start once the empty green sheet has been painted.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => intro.timeScale(DRAW_SPEED).play())
      })

      Promise.all([intro.then(), pageReady()]).then(() => {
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
          <clipPath id="preloader-name">
            <rect x="-2" y="205" width="564" height="124.5" />
          </clipPath>
          <clipPath id="preloader-tagline">
            <rect data-tagline x="102" y="308" width="318" height="24" />
          </clipPath>
        </defs>
        <g className={styles.mark}>
          <path d={POT_AND_STEM} mask="url(#preloader-mark)" />
          {LEAVES.map(({ d, base }) => (
            <path key={base} d={d} data-leaf={base} />
          ))}
        </g>
        <g className={styles.words}>
          <g clipPath="url(#preloader-name)">
            {NAME.map((d, i) => (
              <path key={i} d={d} data-letter />
            ))}
          </g>
          <path d={TAGLINE} clipPath="url(#preloader-tagline)" />
        </g>
      </svg>
    </div>
  )
}
