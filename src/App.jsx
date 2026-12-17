import { useSmoothScroll } from './hooks/useSmoothScroll'
import Opening from './scenes/Opening'

// The page is a stack of scenes. Reorder, add or remove them here.
export default function App() {
  useSmoothScroll()

  return (
    <main>
      <Opening />
    </main>
  )
}
