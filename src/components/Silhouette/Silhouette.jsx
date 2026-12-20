import { useId, useLayoutEffect, useRef } from 'react'
import { gsap } from '../../lib/gsap'
import styles from './Silhouette.module.css'

// How long the whole picture takes to appear, and each piece of it, in seconds
const GROW_TIME = 3.4
const PIECE_TIME = 1.1

// A picture in one colour (see shapes.js). When it scrolls into view its pieces grow
// from the ground up, in the order given; those listed in `art.hanging` come down instead.
// Then the parts that move start to. Visitors who turn motion off see it finished and still.
//
// A piece is either path data or a part that moves, with t in seconds:
//   { turn: (t) => degrees, at: [x, y], parts: [...] }   turns its parts round a point; with
//     shift: (t) => [x, y] as well, it also carries them along
//   { path: (t) => data }                                is drawn anew for every frame
//   { parts: [...] }                                     keeps parts together as one piece
export default function Silhouette({ art, label }) {
  const ref = useRef(null)
  const id = useId()

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const pieces = [...ref.current.querySelectorAll('[data-piece]')]
    const windows = [...ref.current.querySelectorAll('clipPath rect')]
    const uncover = () => pieces.forEach((piece) => piece.removeAttribute('clip-path'))
    const hangs = (i) => art.hanging?.includes(art.pieces[i])
    const motion = createMotion(art, ref.current)

    const ctx = gsap.context(() => {
      // Each piece shows through a window that opens from its foot, or from its top if it hangs
      const boxes = pieces.map((piece) => piece.getBBox())
      windows.forEach((rect, i) => {
        const { x, y, width, height } = boxes[i]
        gsap.set(rect, { attr: { x: x - 2, y: hangs(i) ? y - 2 : y + height + 2, width: width + 4, height: 0 } })
        pieces[i].setAttribute('clip-path', `url(#${rect.parentNode.id})`)
      })
      gsap.to(windows, {
        attr: { y: (i) => boxes[i].y - 2, height: (i) => boxes[i].height + 4 },
        duration: PIECE_TIME,
        ease: 'power2.inOut',
        stagger: { amount: GROW_TIME - PIECE_TIME },
        scrollTrigger: { trigger: ref.current, start: 'top 70%' },
        onComplete: () => {
          uncover()
          motion.start()
        },
      })
    })
    return () => {
      ctx.revert()
      motion.stop()
      uncover()
    }
  }, [art])

  return (
    <svg ref={ref} className={styles.art} viewBox={art.viewBox} role="img" aria-label={label}>
      <defs>
        {art.pieces.map((_, i) => (
          <clipPath key={i} id={`${id}-${i}`}>
            <rect x="0" y="0" width="0" height="0" />
          </clipPath>
        ))}
      </defs>
      {art.pieces.map((piece, i) => (
        <g key={i} data-piece>
          <Part part={piece} />
        </g>
      ))}
    </svg>
  )
}

function Part({ part }) {
  if (typeof part === 'string') return <path d={part} />
  if (part.path) return <path d={part.path(0)} data-moves />
  return (
    <g data-moves={part.turn ? '' : undefined}>
      {part.parts.map((inner, i) => (
        <Part key={i} part={inner} />
      ))}
    </g>
  )
}

// The moving parts, in the order they stand in the page
const movingParts = (part) => [...(part.turn || part.path ? [part] : []), ...(part.parts ?? []).flatMap(movingParts)]

// Moves the parts of `art` inside `svg` once started, but only while it is on screen
function createMotion(art, svg) {
  const parts = art.pieces.flatMap(movingParts)
  const elements = [...svg.querySelectorAll('[data-moves]')]
  let time = 0
  let running = false

  const draw = () =>
    parts.forEach((part, i) => {
      if (part.path) elements[i].setAttribute('d', part.path(time))
      else {
        const [x, y] = part.shift?.(time) ?? [0, 0]
        elements[i].setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${part.turn(time).toFixed(3)} ${part.at.join(' ')})`)
      }
    })
  const tick = (_, delta) => {
    time += Math.min(delta, 50) / 1000
    draw()
  }
  const run = (on) => {
    if (on === running) return
    running = on
    if (on) gsap.ticker.add(tick)
    else gsap.ticker.remove(tick)
  }
  const watcher = new IntersectionObserver(([entry]) => run(entry.isIntersecting))

  return {
    start: () => parts.length > 0 && watcher.observe(svg),
    stop: () => {
      watcher.disconnect()
      run(false)
      time = 0
      draw()
    },
  }
}
