// Прогресс подборки: «Выучено X из N», «На сегодня: K» и полоска.
function DeckProgress({ name, counts }) {
  const percent = counts.total === 0 ? 0 : Math.round((counts.learned / counts.total) * 100)

  if (counts.total === 0) return <p className="text-label text-on-surface-variant">Пока пусто</p>

  return (
    <>
      <p className="text-label text-on-surface-variant">
        Выучено {counts.learned} из {counts.total} (уровень 4–5) · На сегодня: {counts.due}
      </p>
      <div
        role="progressbar"
        aria-label={`Выучено в подборке ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-full bg-outline-variant"
      >
        <div className="h-full bg-primary-strong" style={{ width: `${percent}%` }} />
      </div>
    </>
  )
}

export default DeckProgress
