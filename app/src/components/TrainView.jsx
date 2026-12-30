import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import TagBar from './TagBar.jsx'
import TrainCard from './TrainCard.jsx'
import MiniMap from './MiniMap.jsx'
import Legend from './Legend.jsx'
import TrainSummary from './TrainSummary.jsx'
import { answerSession, applyAnswer, buildQueue, newSession, syncSession } from '@/lib/leitner.js'
import { allTags } from '@/lib/words.js'

// Сколько длится пауза с анимацией уровня перед следующей карточкой, мс.
const LEVEL_PAUSE = 1000

// Проверяет, просит ли система убрать анимацию.
function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Раздел «Тренировка»: очередь сессии, карточка, ответы «Знаю» / «Не знаю», направление.
function TrainView({ cards, deck, activeTag, reverse, onAnswer, onToggleReverse, onSelectTag }) {
  const tags = allTags(cards)
  // Выбранного тега уже нет в подборке — тренируем все слова.
  const currentTag = activeTag !== null && tags.includes(activeTag) ? activeTag : null
  // Сессия: очередь id, «сложные» слова, счётчики итога; собирается при открытии раздела и после F5 — заново.
  const [session, setSession] = useState(() => newSession(buildQueue(cards, currentTag, false)))
  // Id карточки, у которой показана обратная сторона (null — лицом).
  const [flippedId, setFlippedId] = useState(null)
  // Ответ, после которого играет анимация уровня: { id, known, from, to } (null — анимации нет).
  const [pending, setPending] = useState(null)
  // Слова подборки, которые сессия уже учла.
  const [knownIds, setKnownIds] = useState(() => cards.map((item) => item.id))
  const cardRef = useRef(null)

  // Слова добавили или удалили в другой вкладке — подгоняем очередь.
  if (knownIds.length !== cards.length || cards.some((item) => !knownIds.includes(item.id))) {
    setKnownIds(cards.map((item) => item.id))
    setSession(syncSession(session, knownIds, cards, currentTag))
  }

  const { queue, failed, repeat, stats } = session
  const card = queue.length > 0 ? cards.find((item) => item.id === queue[0]) : null
  const hardCards = failed.map((id) => cards.find((item) => item.id === id)).filter(Boolean)
  const flipped = Boolean(card) && card.id === flippedId
  // Отвеченное слово могли удалить в другой вкладке — тогда анимации уже нет.
  const animating = Boolean(card) && pending?.id === card.id

  // После паузы переходим к следующей карточке.
  useEffect(() => {
    if (!pending) return undefined
    const timer = setTimeout(() => {
      setSession((current) => (current.queue[0] === pending.id ? answerSession(current, pending.known) : current))
      setFlippedId(null)
      setPending(null)
    }, LEVEL_PAUSE)
    return () => clearTimeout(timer)
  }, [pending])

  // Переворачивает карточку.
  function flip() {
    if (animating) return
    setFlippedId(flipped ? null : card.id)
  }

  // Переворачивает кнопкой «Показать»: она исчезает, поэтому выделение переходит на карточку.
  function show() {
    flip()
    cardRef.current.focus({ preventScroll: true })
  }

  // Принимает ответ: меняет слово (в повторе — только историю) и двигает очередь.
  // Если уровень изменился, очередь двигается после анимации.
  function answer(known) {
    if (animating) return
    const wasFailed = failed.includes(card.id)
    const nextBox = applyAnswer(card, known, wasFailed, repeat).box
    onAnswer(card.id, known, wasFailed, repeat)
    if (nextBox !== card.box && !reducedMotion()) {
      setPending({ id: card.id, known, from: card.box, to: nextBox })
      return
    }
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
        disabled={animating}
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
            className="h-auto min-h-11 w-full bg-primary-strong px-4 text-body font-semibold text-on-primary hover:bg-primary-strong/90"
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
          <TrainCard
            card={card}
            reverse={reverse}
            flipped={flipped}
            levelChange={animating ? pending : null}
            onFlip={flip}
            cardRef={cardRef}
          />
          {!flipped && (
            <Button
              type="button"
              onClick={show}
              className="h-auto min-h-11 w-full bg-primary-strong px-4 text-body font-semibold text-on-primary hover:bg-primary-strong/90"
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
                disabled={animating}
                className="h-auto min-h-11 flex-1 border-outline bg-secondary-container px-4 text-body font-semibold text-on-secondary-container hover:bg-outline-variant"
              >
                Не знаю
              </Button>
              <Button
                type="button"
                onClick={() => answer(true)}
                disabled={animating}
                className="h-auto min-h-11 flex-1 bg-primary-strong px-4 text-body font-semibold text-on-primary hover:bg-primary-strong/90"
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
