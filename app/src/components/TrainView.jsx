import { useState } from 'react'
import { Button } from '@/components/ui/button'
import TagBar from './TagBar.jsx'
import TrainCard from './TrainCard.jsx'
import MiniMap from './MiniMap.jsx'
import Legend from './Legend.jsx'
import TrainSummary from './TrainSummary.jsx'
import { answerSession, buildQueue, newSession, syncSession } from '@/lib/leitner.js'
import { allTags } from '@/lib/words.js'

// Раздел «Тренировка»: очередь сессии, карточка, ответы «Знаю» / «Не знаю», направление.
function TrainView({ cards, deck, activeTag, reverse, onAnswer, onToggleReverse, onSelectTag }) {
  const tags = allTags(cards)
  // Выбранного тега уже нет в подборке — тренируем все слова.
  const currentTag = activeTag !== null && tags.includes(activeTag) ? activeTag : null
  // Сессия: очередь id, «сложные» слова, счётчики итога; собирается при открытии раздела и после F5 — заново.
  const [session, setSession] = useState(() => newSession(buildQueue(cards, currentTag, false)))
  // Id карточки, у которой показана обратная сторона (null — лицом).
  const [flippedId, setFlippedId] = useState(null)
  // Слова подборки, которые сессия уже учла.
  const [knownIds, setKnownIds] = useState(() => cards.map((item) => item.id))

  // Слова добавили или удалили в другой вкладке — подгоняем очередь.
  if (knownIds.length !== cards.length || cards.some((item) => !knownIds.includes(item.id))) {
    setKnownIds(cards.map((item) => item.id))
    setSession(syncSession(session, knownIds, cards, currentTag))
  }

  const { queue, failed, repeat, stats } = session
  const card = queue.length > 0 ? cards.find((item) => item.id === queue[0]) : null
  const hardCards = failed.map((id) => cards.find((item) => item.id === id)).filter(Boolean)
  const flipped = Boolean(card) && card.id === flippedId

  // Переворачивает карточку.
  function flip() {
    setFlippedId(flipped ? null : card.id)
  }

  // Принимает ответ: меняет слово (в повторе — только историю) и двигает очередь.
  function answer(known) {
    onAnswer(card.id, known, failed.includes(card.id), repeat)
    setSession(answerSession(session, known))
    setFlippedId(null)
  }

  // Начинает новую сессию: по словам на сегодня или по всем («Тренировать всё равно»).
  function startNew(practiceAll) {
    setSession(newSession(buildQueue(cards, currentTag, practiceAll)))
    setFlippedId(null)
  }

  // Начинает повтор только сложных слов прошлой сессии.
  function startRepeat() {
    setSession(newSession(hardCards.map((item) => item.id), true))
    setFlippedId(null)
  }

  // Меняет направление карточки; текущая карточка снова лицом.
  function toggleDirection() {
    onToggleReverse()
    setFlippedId(null)
  }

  return (
    <section aria-label="Тренировка" className="flex flex-col gap-4">
      <Button
        type="button"
        variant="outline"
        onClick={toggleDirection}
        className="h-auto min-h-11 w-full border-outline-variant bg-secondary-container px-4 text-body font-semibold text-on-secondary-container hover:bg-outline-variant"
      >
        {reverse ? 'Перевод → слово' : 'Слово → перевод'}
      </Button>
      {tags.length > 0 && <TagBar tags={tags} activeTag={currentTag} onSelect={onSelectTag} />}
      {cards.length === 0 && <p className="py-6 text-center text-body">Добавьте первую карточку</p>}
      {cards.length > 0 && <MiniMap cards={cards} currentId={card ? card.id : null} />}
      {repeat && <p className="text-center font-bold">Повтор сложных</p>}
      {cards.length > 0 && !card && stats.total === 0 && (
        <>
          <p className="py-6 text-center text-body">На сегодня всё повторено</p>
          <Button
            type="button"
            onClick={() => startNew(true)}
            className="h-auto min-h-11 w-full bg-primary-strong px-4 text-body font-semibold text-surface-container hover:bg-primary-strong/90"
          >
            Тренировать всё равно
          </Button>
        </>
      )}
      {cards.length > 0 && !card && stats.total > 0 && (
        <TrainSummary
          stats={stats}
          cards={cards}
          deck={deck}
          hardCards={hardCards}
          onRepeat={startRepeat}
          onNew={() => startNew(false)}
        />
      )}
      {card && (
        <>
          <TrainCard card={card} reverse={reverse} flipped={flipped} onFlip={flip} />
          {!flipped && (
            <Button
              type="button"
              onClick={flip}
              className="h-auto min-h-11 w-full bg-primary-strong px-4 text-body font-semibold text-surface-container hover:bg-primary-strong/90"
            >
              Показать
            </Button>
          )}
          {flipped && (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => answer(false)}
                className="h-auto min-h-11 flex-1 border-outline bg-secondary-container px-4 text-body font-semibold text-on-secondary-container hover:bg-outline-variant"
              >
                Не знаю
              </Button>
              <Button
                type="button"
                onClick={() => answer(true)}
                className="h-auto min-h-11 flex-1 bg-primary-strong px-4 text-body font-semibold text-surface-container hover:bg-primary-strong/90"
              >
                Знаю
              </Button>
            </div>
          )}
        </>
      )}
      {cards.length > 0 && <Legend />}
    </section>
  )
}

export default TrainView
