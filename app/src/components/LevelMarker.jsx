// Контур одной из пяти частей маркера (SVG-путь).
function partPath(partIndex) {
  const startAngle = ((-90 + partIndex * 72 + 2) * Math.PI) / 180
  const endAngle = ((-90 + (partIndex + 1) * 72 - 2) * Math.PI) / 180
  const radius = 19
  const center = 20
  const startX = center + radius * Math.cos(startAngle)
  const startY = center + radius * Math.sin(startAngle)
  const endX = center + radius * Math.cos(endAngle)
  const endY = center + radius * Math.sin(endAngle)
  return `M${center},${center} L${startX.toFixed(2)},${startY.toFixed(2)} A${radius},${radius} 0 0 1 ${endX.toFixed(2)},${endY.toFixed(2)} Z`
}

const PARTS = [0, 1, 2, 3, 4]

// Метка уровня слова: круг из пяти частей, закрашено столько частей, каков уровень (0–5).
// word — слово для подсказки (необязательно).
function LevelMarker({ level, size = 28, word }) {
  const safeLevel = Math.max(0, Math.min(5, Number(level) || 0))
  const label = `${word ? `${word}: ` : ''}Уровень ${safeLevel} из 5`

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="inline-block flex-none leading-none"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 40 40" aria-hidden="true" className="block h-full w-full">
        {PARTS.map((part) => (
          <path
            key={part}
            d={partPath(part)}
            strokeWidth="1"
            strokeLinejoin="round"
            className={`transition-colors duration-200 motion-reduce:transition-none ${
              part < safeLevel ? 'fill-primary-strong stroke-primary-strong' : 'fill-surface-container stroke-outline'
            }`}
          />
        ))}
      </svg>
    </span>
  )
}

export default LevelMarker
