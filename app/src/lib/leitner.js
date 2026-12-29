import { matchesTag } from './words.js'
import { today } from './storage.js'

// Дней до повторения по уровням 0–5.
export const INTERVALS = [0, 1, 3, 7, 14, 30]

// Через сколько карточек вернётся слово после «Не знаю».
const REQUEUE_GAP = 3

// Добавляет ведущий ноль к числу меньше десяти.
function padTwo(number) {
  return number < 10 ? `0${number}` : String(number)
}

// Возвращает дату через указанное число дней в формате ГГГГ-ММ-ДД.
export function addDays(days) {
  const now = new Date()
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`
}

// Сравнивает карточки: раньше дата — раньше показ, при равенстве — меньший уровень.
function compareByReview(first, second) {
  if (first.nextReview !== second.nextReview) return first.nextReview < second.nextReview ? -1 : 1
  return first.box - second.box
}

// Собирает очередь id: слова под выбранный тег, которые пора повторить (или все).
export function buildQueue(cards, activeTag, practiceAll) {
  const day = today()
  return cards
    .filter((card) => matchesTag(card, activeTag) && (practiceAll || card.nextReview <= day))
    .sort(compareByReview)
    .map((card) => card.id)
}

// Возвращает новую очередь: слово вставлено примерно через 3 карточки (короче — в конец).
export function requeue(queue, id) {
  const position = Math.min(REQUEUE_GAP, queue.length)
  return [...queue.slice(0, position), id, ...queue.slice(position)]
}

// Возвращает новую карточку после ответа: уровень, дата, счётчики и история (до 50 записей).
// wasFailed — на это слово в сессии уже отвечали «Не знаю». repeat — повтор сложных: уровень и дата не меняются.
export function applyAnswer(card, known, wasFailed, repeat = false) {
  const entry = repeat ? { d: today(), ok: known, r: true } : { d: today(), ok: known }
  const history = [...card.history, entry].slice(-50)
  if (repeat) return { ...card, history }
  if (known) {
    const box = wasFailed ? 1 : Math.min(card.box + 1, 5)
    return { ...card, box, nextReview: addDays(INTERVALS[box]), known: card.known + 1, history }
  }
  return { ...card, box: 0, nextReview: today(), unknown: card.unknown + 1, history }
}

// Начинает сессию: очередь id и пустые счётчики итога. repeat — повтор сложных слов.
export function newSession(queue, repeat = false) {
  return { queue, failed: [], repeat, stats: { total: queue.length, known: 0, unknown: 0, first: {}, firstOk: 0 } }
}

// Подгоняет сессию под новый набор слов (их изменили в другой вкладке).
// knownIds — слова, которые были до изменения.
export function syncSession(session, knownIds, cards, activeTag) {
  const added = cards.filter((card) => !knownIds.includes(card.id))
  // Очередь уже пуста, а слова появились — начинаем новую сессию.
  if (session.queue.length === 0 && added.length > 0) return newSession(buildQueue(cards, activeTag, false))
  const queue = session.queue.filter((id) => cards.some((card) => card.id === id))
  // Удалённые слова без ответа больше не входят в итог.
  const dropped = session.queue.filter((id) => !queue.includes(id) && !(id in session.stats.first)).length
  const appended = session.repeat
    ? []
    : added.filter((card) => matchesTag(card, activeTag)).map((card) => card.id)
  const total = session.stats.total - dropped + appended.length
  return { ...session, queue: [...queue, ...appended], stats: { ...session.stats, total } }
}

// Возвращает новую сессию после ответа на первую карточку очереди.
export function answerSession(session, known) {
  const id = session.queue[0]
  const { stats } = session
  const isFirst = !(id in stats.first)
  const nextStats = {
    ...stats,
    known: stats.known + (known ? 1 : 0),
    unknown: stats.unknown + (known ? 0 : 1),
    first: isFirst ? { ...stats.first, [id]: known } : stats.first,
    firstOk: stats.firstOk + (isFirst && known ? 1 : 0),
  }
  const rest = session.queue.slice(1)
  if (known) return { ...session, queue: rest, stats: nextStats }
  const failed = session.failed.includes(id) ? session.failed : [...session.failed, id]
  return { ...session, queue: requeue(rest, id), failed, stats: nextStats }
}
