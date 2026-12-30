import { Button } from '@/components/ui/button'
import DeckProgress from './DeckProgress.jsx'
import { countProgress, plural } from '@/lib/decks.js'

// Итог сессии: числа, прогресс подборки, сложные слова и кнопки.
function TrainSummary({ stats, cards, deck, hardCards, onRepeat, onNew }) {
  const high = cards.filter((card) => card.box >= 4).length
  const low = cards.length - high
  const firstPercent = stats.total ? Math.round((stats.firstOk * 100) / stats.total) : 0

  return (
    <section aria-label="Итог сессии" className="rounded-md border border-outline-variant bg-surface-container p-4 text-on-surface shadow-level1">
      <h2 className="mb-2 text-title font-semibold">Итог сессии</h2>
      <ul className="mb-4 list-disc pl-6 *:py-1 *:wrap-anywhere">
        <li>Карточек: <b>{stats.total}</b></li>
        <li>С первого раза в этой сессии: <b>{stats.firstOk} из {stats.total} ({firstPercent}%)</b></li>
        <li>Пришлось повторять: <b>{hardCards.length}</b></li>
        <li>
          Уровни в подборке:
          <ul className="mt-1 list-disc pl-4 *:py-1">
            <li>не выучено (уровень 0–3): <b>{low} {plural(low, 'слово', 'слова', 'слов')}</b></li>
            <li>выучено (уровень 4–5): <b>{high} {plural(high, 'слово', 'слова', 'слов')}</b></li>
          </ul>
        </li>
        <li>Ответов всего: <b>{stats.known + stats.unknown} (Знаю {stats.known}, Не знаю {stats.unknown})</b></li>
      </ul>
      <h3 className="mt-4 mb-1 text-body font-semibold wrap-anywhere">Подборка: {deck.name}</h3>
      <div className="my-2 flex flex-col gap-2 md:max-w-sm">
        <DeckProgress name={deck.name} counts={countProgress(cards, deck.id)} />
      </div>
      {hardCards.length > 0 && (
        <>
          <h3 className="mt-4 mb-1 text-body font-semibold">Сложные слова</h3>
          <ul className="mb-4 list-disc pl-6">
            {hardCards.map((card) => (
              <li key={card.id} className="py-1 wrap-anywhere">
                <b>{card.word}</b> — {card.translation}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {hardCards.length > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={onRepeat}
            className="h-auto min-h-11 flex-1 border-outline-variant bg-secondary-container px-4 text-body font-semibold text-on-secondary-container hover:bg-outline-variant"
          >
            Повторить сложные
          </Button>
        )}
        <Button
          type="button"
          onClick={onNew}
          className="h-auto min-h-11 flex-1 bg-primary-strong px-4 text-body font-semibold text-surface-container hover:bg-primary-strong/90"
        >
          Новая сессия
        </Button>
      </div>
    </section>
  )
}

export default TrainSummary
