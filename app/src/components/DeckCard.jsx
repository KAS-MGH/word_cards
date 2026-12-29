import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import DeckProgress from './DeckProgress.jsx'
import LevelMarker from './LevelMarker.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { plural } from '@/lib/decks.js'

const SMALL_BUTTON = 'h-auto min-h-11 flex-1 border-outline bg-surface-container px-3 text-label text-on-surface hover:bg-secondary-container'

// Карточка подборки: название, прогресс, маркеры слов и кнопки действий.
function DeckCard({ deck, cards, counts, isActive, canDelete, onSelect, onRename, onDelete }) {
  const isDone = counts.total > 0 && counts.learned === counts.total

  return (
    <Card className={`text-on-surface ${isDone ? 'bg-primary-container' : 'bg-surface-container'}`}>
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
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={isActive}
            onClick={() => onSelect(deck.id)}
            className="h-auto min-h-11 flex-1 bg-primary-strong px-3 text-label text-surface-container hover:bg-primary-strong/90"
          >
            {isActive ? 'Выбрана' : 'Выбрать'}
          </Button>
          <Button type="button" variant="outline" onClick={() => onRename(deck)} className={SMALL_BUTTON}>
            Переименовать
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!canDelete}
            onClick={() => onDelete(deck)}
            className={SMALL_BUTTON}
          >
            Удалить
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default DeckCard
