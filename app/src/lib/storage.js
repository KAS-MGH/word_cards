// Чтение и запись данных в localStorage. Ключи и формат — как в старой странице.
export const KEY = 'wordcards.v1'
export const SETTINGS_KEY = 'wordcards.settings.v1'

const TABS = ['decks', 'train', 'cards']

// Добавляет ведущий ноль к числу меньше десяти: 5 -> '05'.
function padTwo(number) {
  return number < 10 ? `0${number}` : String(number)
}

// Возвращает день в формате ГГГГ-ММ-ДД, местное время.
export function today() {
  const now = new Date()
  return `${now.getFullYear()}-${padTwo(now.getMonth() + 1)}-${padTwo(now.getDate())}`
}

// Переводит значение в число; если это не число — возвращает 0.
function toNumberOrZero(value) {
  const number = Number(value)
  return Number.isNaN(number) ? 0 : number
}

// Проверяет, что запись из хранилища похожа на карточку.
function isSavedCard(card) {
  return (
    card !== null &&
    typeof card === 'object' &&
    typeof card.word === 'string' &&
    typeof card.translation === 'string'
  )
}

// Всегда оставляет хотя бы одну подборку; повреждённые записи отбрасываются.
function normalizeDecks(savedDecks) {
  const result = []
  if (Array.isArray(savedDecks)) {
    savedDecks.forEach((deck) => {
      const isValid =
        deck &&
        typeof deck.id === 'string' &&
        deck.id !== '' &&
        typeof deck.name === 'string' &&
        deck.name.trim() !== ''
      if (isValid && !result.some((added) => added.id === deck.id)) {
        result.push({ id: deck.id, name: deck.name })
      }
    })
  }
  if (result.length === 0) result.push({ id: 'main', name: 'Основная' })
  return result
}

// Возвращает новую карточку с недостающими полями; существующие поля не удаляются.
function normalizeCard(card, index, decks) {
  const box = Number(card.box)
  const hasId = typeof card.id === 'string' && card.id !== ''
  const hasDeck = decks.some((deck) => deck.id === card.deck)
  return {
    ...card,
    id: hasId ? card.id : `${Date.now().toString(36)}${index}${Math.random().toString(36).slice(2, 6)}`,
    box: Number.isFinite(box) ? Math.max(0, Math.min(5, Math.floor(box))) : 0,
    nextReview: typeof card.nextReview === 'string' && card.nextReview !== '' ? card.nextReview : today(),
    history: Array.isArray(card.history) ? card.history : [],
    known: toNumberOrZero(card.known),
    unknown: toNumberOrZero(card.unknown),
    deck: hasDeck ? card.deck : decks[0].id,
  }
}

// Читает сохранённые данные; при пустом или повреждённом хранилище возвращает пустые.
export function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved && Array.isArray(saved.cards)) {
      const decks = normalizeDecks(saved.decks)
      const cards = saved.cards
        .filter(isSavedCard)
        .map((card, index) => normalizeCard(card, index, decks))
      return { ...saved, cards, decks, step: toNumberOrZero(saved.step) }
    }
  } catch {
    // Пусто или повреждено — начинаем с пустых данных.
  }
  return { cards: [], step: 0, decks: normalizeDecks(null) }
}

// Читает настройки и текущий раздел; лишнее заменяет значениями по умолчанию.
export function loadSettings() {
  const defaults = { reverse: false, activeTag: null, lastLang: '', activeDeck: null, tab: 'decks', theme: 'light' }
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY))
    if (saved && typeof saved === 'object') {
      return {
        ...saved,
        reverse: saved.reverse === true,
        activeTag: typeof saved.activeTag === 'string' ? saved.activeTag : null,
        lastLang: typeof saved.lastLang === 'string' ? saved.lastLang : '',
        activeDeck: typeof saved.activeDeck === 'string' ? saved.activeDeck : null,
        tab: TABS.includes(saved.tab) ? saved.tab : 'decks',
        theme: saved.theme === 'dark' ? 'dark' : 'light',
      }
    }
  } catch {
    // Повреждено — берём значения по умолчанию.
  }
  return defaults
}

// Возвращает настройки, которые изменила другая вкладка; открытый раздел у каждой вкладки свой.
export function changedSettings(oldValue, newValue) {
  try {
    const before = JSON.parse(oldValue) ?? {}
    const after = JSON.parse(newValue) ?? {}
    const fresh = loadSettings()
    const keys = Object.keys(fresh).filter((key) => key !== 'tab' && before[key] !== after[key])
    return Object.fromEntries(keys.map((key) => [key, fresh[key]]))
  } catch {
    // Повреждено — свои настройки не меняем.
    return {}
  }
}

// Сохраняет данные карточек и подборок.
export function saveData(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // Хранилище недоступно или заполнено — страница продолжает работать.
  }
}

// Сохраняет настройки.
export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Хранилище недоступно — страница продолжает работать.
  }
}
