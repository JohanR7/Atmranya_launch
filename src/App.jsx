import { useCallback, useState } from 'react'
import Preloader from './components/Preloader/Preloader'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import { finishIntro, introPending } from './lib/intro'
import Opening from './scenes/Opening'

// The page is a stack of scenes. Reorder, add or remove them here.
export default function App() {
  const [loading, setLoading] = useState(introPending)
  useSmoothScroll(!loading)

  const handleDone = useCallback(() => {
    finishIntro()
    setLoading(false)
  }, [])

  return (
    <>
      {loading && <Preloader onDone={handleDone} />}
      <main>
        <Opening />
      </main>
    </>
  )
}
