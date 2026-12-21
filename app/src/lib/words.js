import { WC_DICT } from './dict.js'
import { normalizeText } from './decks.js'
import { today } from './storage.js'

// Языки слов: [код, подпись, код для озвучки].
export const LANGS = [
  ['', 'Язык слова: не выбран', ''],
  ['en', 'English', 'en-US'],
  ['kk', 'Қазақша', 'kk-KZ'],
  ['ru', 'Русский', 'ru-RU'],
  ['de', 'Deutsch', 'de-DE'],
  ['fr', 'Français', 'fr-FR'],
  ['es', 'Español', 'es-ES'],
  ['tr', 'Türkçe', 'tr-TR'],
]

// Части речи: [код, подпись].
export const POS = [
  ['', 'Часть речи: не выбрана'],
  ['noun', 'существительное'],
  ['verb', 'глагол'],
  ['adj', 'прилагательное'],
  ['adv', 'наречие'],
  ['pron', 'местоимение'],
  ['prep', 'предлог'],
  ['conj', 'союз'],
  ['interj', 'междометие'],
  ['phrase', 'фраза'],
]

const ACCENTS = [['us', 'US'], ['uk', 'UK'], ['au', 'AU']]

// Возвращает подпись списка по коду; если кода нет — пустую строку.
export function labelOf(list, code) {
  const item = list.find((entry) => entry[0] === code)
  return item ? item[1] : ''
}

// Возвращает подпись акцента по коду.
export function accentLabel(code) {
  return labelOf(ACCENTS, code || '')
}

// Разбирает строку тегов через запятую: без повторов, до 5 тегов по 20 символов.
export function parseTags(text) {
  const result = []
  String(text || '').split(',').forEach((part) => {
    const tag = normalizeText(part).slice(0, 20).trim()
    if (tag && !result.includes(tag) && result.length < 5) result.push(tag)
  })
  return result
}

// Возвращает теги карточки; если их нет — пустой список.
export function tagsOf(card) {
  return Array.isArray(card.tags) ? card.tags : []
}

// Собирает отсортированный список тегов подборки без повторов.
export function allTags(cards) {
  const result = []
  cards.forEach((card) => {
    tagsOf(card).forEach((tag) => {
      if (!result.includes(tag)) result.push(tag)
    })
  })
  return result.sort()
}

// Проверяет, подходит ли карточка под выбранный тег (null — все).
export function matchesTag(card, activeTag) {
  return activeTag === null || tagsOf(card).includes(activeTag)
}

// Проверяет, подходит ли карточка под поисковый запрос (пустой запрос подходит всем).
export function matchesQuery(card, query) {
  const searchText = query.trim().toLowerCase()
  if (!searchText) return true
  const haystack = [card.word, card.translation, card.example || '', card.note || '', ...tagsOf(card)].join('\n')
  return haystack.toLowerCase().includes(searchText)
}

// Проверяет, есть ли в подборке такое же слово (кроме карточки exceptId).
export function isDuplicateWord(word, deckCards, exceptId) {
  const normalizedWord = normalizeText(word)
  return deckCards.some((card) => card.id !== exceptId && normalizeText(card.word) === normalizedWord)
}

// Возвращает ошибку формы слова: { field, message } или null (значения уже без пробелов).
export function wordFormError(fields, deckCards, exceptId) {
  if (!fields.word) return { field: 'word', message: 'Заполните слово и перевод' }
  if (!fields.translation) return { field: 'translation', message: 'Заполните слово и перевод' }
  if (isDuplicateWord(fields.word, deckCards, exceptId)) {
    return { field: 'word', message: 'Такая карточка уже есть' }
  }
  return null
}

// Собирает варианты транскрипции из словаря: один, если акценты совпадают, иначе три.
export function transcriptionVariants(word, lang) {
  const entry = lang === 'en' ? WC_DICT[normalizeText(word)] : null
  if (!Array.isArray(entry)) return []
  const spellings = [entry[0], entry[1], entry[2] || entry[1]]
  const same = spellings[0] === spellings[1] && spellings[1] === spellings[2]
  const count = same ? 1 : 3
  const variants = []
  for (let index = 0; index < count; index += 1) {
    variants.push({
      transcription: spellings[index],
      accent: same ? '' : ACCENTS[index][0],
      label: same ? spellings[0] : `${ACCENTS[index][1]} ${spellings[index]}`,
    })
  }
  return variants
}

// Проверяет, что символ — буква или цифра.
function isLetterChar(char) {
  return Boolean(char) && /[\p{L}\p{N}]/u.test(char)
}

// Ищет слово целиком (не внутри другого слова) в тексте нижнего регистра; возвращает позицию или -1.
function findWholeWord(lowerText, lowerWord) {
  let from = 0
  while (from <= lowerText.length) {
    const position = lowerText.indexOf(lowerWord, from)
    if (position < 0) return -1
    const before = lowerText.charAt(position - 1)
    const after = lowerText.charAt(position + lowerWord.length)
    if (!isLetterChar(before) && !isLetterChar(after)) return position
    from = position + 1
  }
  return -1
}

// Делит пример на три части: до слова, само слово, после слова (слова нет — одна часть).
export function splitExample(example, word) {
  const lower = example.toLowerCase()
  const lowerWord = String(word || '').trim().toLowerCase()
  const canSearch = lowerWord !== '' && lower.length === example.length
  const position = canSearch ? findWholeWord(lower, lowerWord) : -1
  if (position < 0) return [example, '', '']
  return [
    example.slice(0, position),
    example.slice(position, position + lowerWord.length),
    example.slice(position + lowerWord.length),
  ]
}

// Создаёт новый id карточки.
function makeCardId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

// Собирает новую карточку из значений формы — в том же формате, что и старая страница.
export function createCardRecord(fields, deckId, step) {
  return {
    id: makeCardId(),
    word: fields.word,
    translation: fields.translation,
    example: fields.example,
    lang: fields.lang,
    transcription: fields.transcription,
    accent: fields.transcription ? fields.accent : '',
    pos: fields.pos,
    note: fields.note,
    tags: fields.tags,
    box: 0,
    due: step,
    nextReview: today(),
    history: [],
    known: 0,
    unknown: 0,
    deck: deckId,
  }
}
