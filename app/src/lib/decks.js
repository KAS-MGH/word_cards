import { today } from './storage.js'

export const MAX_DECK_NAME = 30

// Приводит текст к виду для сравнения: без лишних пробелов и в нижнем регистре.
export function normalizeText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().toLowerCase()
}

// Возвращает выбранную подборку; если её нет — первую.
export function findActiveDeck(decks, activeId) {
  return decks.find((deck) => deck.id === activeId) || decks[0]
}

// Считает карточки подборки: всего, выучено (уровень 4–5) и к повторению сегодня.
export function countProgress(cards, deckId) {
  const todayDate = today()
  const counts = { total: 0, learned: 0, due: 0 }
  cards.forEach((card) => {
    if (card.deck !== deckId) return
    counts.total += 1
    if (card.box >= 4) counts.learned += 1
    if (card.nextReview <= todayDate) counts.due += 1
  })
  return counts
}

// Возвращает текст ошибки названия или '' (name уже без пробелов по краям).
export function deckNameError(name, decks, exceptId) {
  if (!name) return 'Введите название'
  if (name.length > MAX_DECK_NAME) return `Не больше ${MAX_DECK_NAME} символов`
  const normalizedName = normalizeText(name)
  const isDuplicate = decks.some(
    (deck) => deck.id !== exceptId && normalizeText(deck.name) === normalizedName,
  )
  return isDuplicate ? 'Такая подборка уже есть' : ''
}

// Создаёт уникальный id новой подборки.
export function makeDeckId() {
  return `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

// Выбирает форму слова по числу: 1 слово, 2 слова, 5 слов.
export function plural(count, one, few, many) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}
