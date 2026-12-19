import { useCallback, useState } from 'react'
import Nav from './components/Nav/Nav'
import Preloader from './components/Preloader/Preloader'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import { finishIntro, introPending } from './lib/intro'
import Honey from './scenes/Honey'
import Opening from './scenes/Opening'
import Pickles from './scenes/Pickles'

// The page is a stack of scenes. Reorder, add or remove them here.
export default function App() {
  const [loading, setLoading] = useState(introPending)
  useSmoothScroll(!loading)

  const handleDone = useCallback(() => setLoading(false), [])

  return (
    <>
      {loading && <Preloader onReveal={finishIntro} onDone={handleDone} />}
      <Nav />
      <main>
        <Opening />
        <Honey />
        <Pickles />
      </main>
    </>
  )
}
