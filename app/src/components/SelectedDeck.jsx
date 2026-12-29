import DeckProgress from './DeckProgress.jsx'

// Блок «Выбрана подборка»: название и прогресс; виден в «Тренировке» и «Карточках».
function SelectedDeck({ deck, counts }) {
  return (
    <section
      aria-label="Выбранная подборка"
      className="mb-4 rounded-md border border-outline-variant bg-surface-container px-4 py-2 text-on-surface shadow-level1"
    >
      <p className="wrap-anywhere">
        Выбрана подборка: <b>{deck.name}</b>
      </p>
      <div className="my-2 flex flex-col gap-2 md:max-w-sm">
        <DeckProgress name={deck.name} counts={counts} />
      </div>
    </section>
  )
}

export default SelectedDeck
