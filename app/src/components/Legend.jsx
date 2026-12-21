import LevelMarker from './LevelMarker.jsx'

const LEVELS = [0, 1, 2, 3, 4, 5]

// Легенда: маркеры уровней 0–5 с подписью.
function Legend() {
  return (
    <div role="group" aria-label="Легенда" className="flex flex-wrap items-center justify-center gap-4 text-center text-label text-on-surface-variant">
      {LEVELS.map((level) => (
        <span key={level} className="inline-flex items-center gap-2">
          <LevelMarker level={level} size={22} />
          {level}
        </span>
      ))}
      <span>Показатели уровня заучивания слов</span>
    </div>
  )
}

export default Legend
