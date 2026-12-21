import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const SMALL_BUTTON = 'h-auto min-h-11 flex-1 border-outline bg-surface-container px-3 text-label text-on-surface hover:bg-secondary-container'

// Карточка подборки: название, прогресс и кнопки действий.
function DeckCard({ deck, counts, isActive, canDelete, onSelect, onRename, onDelete }) {
  const percent = counts.total === 0 ? 0 : Math.round((counts.learned / counts.total) * 100)

  return (
    <Card className="bg-surface-container text-on-surface">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-title wrap-anywhere">
          {deck.name}
          {isActive && (
            <Badge className="bg-primary-strong text-surface-container">Активная</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {counts.total === 0 ? (
          <p className="text-label text-on-surface-variant">Пока пусто</p>
        ) : (
          <>
            <p className="text-label text-on-surface-variant">
              Выучено {counts.learned} из {counts.total} (уровень 4–5) · На сегодня: {counts.due}
            </p>
            <div
              role="progressbar"
              aria-label={`Выучено в подборке ${deck.name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-2 overflow-hidden rounded-full bg-outline-variant"
            >
              <div className="h-full bg-primary-strong" style={{ width: `${percent}%` }} />
            </div>
          </>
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
