import { Button } from '@/components/ui/button'
import DeckProgress from './DeckProgress.jsx'
import LevelMarker from './LevelMarker.jsx'
import { plural } from '@/lib/decks.js'

const PANEL_LIMIT = 30
const PANEL_BUTTON = 'h-auto min-h-11 border-outline bg-surface-container px-3 text-label whitespace-normal text-on-surface hover:bg-secondary-container'

// Панель выбранной подборки: прогресс, слова с маркерами и действия.
// Справа на компьютере, снизу на телефоне; на низком экране кнопки стоят над словами.
function DeckPanel({ deck, cards, counts, canDelete, onClose, onAddWord, onStartTrain, onRename, onDelete }) {
  const shown = cards.slice(0, PANEL_LIMIT)
  const rest = cards.length - shown.length

  return (
    <aside
      aria-label="Панель подборки"
      className="flex flex-col gap-2 overflow-y-auto rounded-xl border border-outline bg-surface-container p-4 text-on-surface shadow-level1 wrap-anywhere *:shrink-0 max-md:fixed max-md:inset-x-2 max-md:bottom-26 min-[660px]:max-md:right-22 max-md:z-9 max-md:max-h-[50vh] max-md:[@media(max-height:500px)]:max-h-[calc(100dvh-112px)] md:sticky md:top-4 md:max-h-[calc(100dvh-112px)]"
    >
      {/* Шапка закреплена: название и «✕» не уезжают при прокрутке. */}
      <div className="sticky -top-4 z-1 -mx-4 -mt-4 flex items-start gap-2 bg-surface-container px-4 pt-4 pb-2">
        <h2 className="min-w-0 flex-1 self-center text-title font-semibold">{deck.name}</h2>
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          aria-label="Закрыть"
          title="Закрыть"
          className="size-11 flex-none rounded-full text-title text-on-surface hover:bg-secondary-container"
        >
          ✕
        </Button>
      </div>
      <DeckProgress name={deck.name} counts={counts} />
      {shown.length > 0 && (
        <ul className="my-2 grid grid-cols-2 gap-2 [@media(max-height:500px)]:order-1">
          {shown.map((card) => (
            <li key={card.id} className="flex min-w-0 items-center gap-2">
              <LevelMarker level={card.box} size={24} word={card.word} />
              <b className="min-w-0 text-body">{card.word}</b>
            </li>
          ))}
        </ul>
      )}
      {rest > 0 && (
        <p className="text-label text-on-surface-variant [@media(max-height:500px)]:order-2">
          и ещё {rest} {plural(rest, 'слово', 'слова', 'слов')}
        </p>
      )}
      <div className="flex flex-col gap-2 [@media(max-height:500px)]:grid [@media(max-height:500px)]:grid-cols-2">
        <Button type="button" variant="outline" onClick={onAddWord} className={PANEL_BUTTON}>
          Добавить слово
        </Button>
        <Button type="button" variant="outline" onClick={onStartTrain} className={PANEL_BUTTON}>
          Начать тренировку
        </Button>
        <Button type="button" variant="outline" onClick={() => onRename(deck)} className={PANEL_BUTTON}>
          Редактировать подборку
        </Button>
        {canDelete ? (
          <Button type="button" variant="outline" onClick={() => onDelete(deck)} className={PANEL_BUTTON}>
            Удалить
          </Button>
        ) : (
          <p className="self-center text-label text-on-surface-variant">Нужна хотя бы одна подборка</p>
        )}
      </div>
    </aside>
  )
}

export default DeckPanel
