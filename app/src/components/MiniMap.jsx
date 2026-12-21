import { useEffect, useRef, useState } from 'react'
import LevelMarker from './LevelMarker.jsx'

const SIZE = 20
const GAP = 8
const PADDING = 16
// Место под подпись «ещё N».
const MORE_WIDTH = 64

// Находит, с какого слова показывать ряд, чтобы текущее слово было видно.
function firstVisibleIndex(cards, currentId, fit) {
  const index = cards.findIndex((card) => card.id === currentId)
  if (index < 0) return 0
  return Math.max(0, Math.min(index - (index % fit), cards.length - fit))
}

// Мини-карта подборки: ряд маркеров уровней, текущее слово в кольце.
function MiniMap({ cards, currentId }) {
  const boxRef = useRef(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const box = boxRef.current
    if (!box) return undefined
    const observer = new ResizeObserver(() => setWidth(box.clientWidth))
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  const inner = Math.max(0, width - PADDING)
  const fitAll = Math.max(1, Math.floor((inner + GAP) / (SIZE + GAP)))
  const hasMore = cards.length > fitAll
  const fit = hasMore ? Math.max(1, Math.floor((inner - MORE_WIDTH + GAP) / (SIZE + GAP))) : fitAll
  const start = firstVisibleIndex(cards, currentId, fit)
  const visible = cards.slice(start, start + fit)

  return (
    <div
      ref={boxRef}
      role="group"
      aria-label="Мини-карта подборки"
      className="flex items-center gap-2 overflow-hidden rounded-md bg-surface-container p-2 shadow-level1"
    >
      {visible.map((card) => (
        <span
          key={card.id}
          className={`flex-none rounded-full ${card.id === currentId ? 'ring-2 ring-primary-strong ring-offset-2 ring-offset-surface-container' : ''}`}
        >
          <LevelMarker level={card.box} size={SIZE} />
        </span>
      ))}
      {hasMore && (
        <span className="ml-auto flex-none text-label whitespace-nowrap text-on-surface-variant">
          ещё {cards.length - visible.length}
        </span>
      )}
    </div>
  )
}

export default MiniMap
