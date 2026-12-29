import { Badge } from '@/components/ui/badge'
import DeckProgress from './DeckProgress.jsx'
import LevelMarker from './LevelMarker.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { plural } from '@/lib/decks.js'

// Карточка подборки: название, прогресс, маркеры слов. Нажатие выбирает подборку и открывает панель.
function DeckCard({ deck, cards, counts, isActive, onOpen }) {
  const isDone = counts.total > 0 && counts.learned === counts.total

  // Enter и пробел работают так же, как нажатие.
  function handleKeyDown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    onOpen(deck.id)
  }

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`Подборка ${deck.name}`}
      aria-pressed={isActive}
      onClick={() => onOpen(deck.id)}
      onKeyDown={handleKeyDown}
      className={`cursor-pointer text-on-surface outline-offset-2 outline-primary-strong focus-visible:outline-2 ${
        isDone ? 'bg-primary-container' : 'bg-surface-container hover:bg-secondary-container'
      } ${isActive ? 'outline-2' : ''}`}
    >
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-title wrap-anywhere">
          {deck.name}
          {isActive && (
            <Badge className="bg-primary-strong text-surface-container text-label-sm">Активная</Badge>
          )}
          <Badge className="bg-secondary-container text-on-secondary-container text-label-sm">
            {counts.total} {plural(counts.total, 'карточка', 'карточки', 'карточек')}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <DeckProgress name={deck.name} counts={counts} />
        {isDone && (
          <Badge className="bg-primary-strong text-surface-container text-label-sm">✓ Всё выучено</Badge>
        )}
        {cards.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {cards.map((card) => (
              <LevelMarker key={card.id} level={card.box} size={18} word={card.word} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default DeckCard
