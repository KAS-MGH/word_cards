import { useState } from 'react'

const LANGUAGES = [
  { value: 'English', label: 'Английский' },
  { value: 'Русский', label: 'Русский' },
  { value: 'Қазақша', label: 'Казахский' },
]

const ACCENTS = [
  { value: 'UK', label: 'Британский' },
  { value: 'AU', label: 'Австралийский' },
  { value: 'US', label: 'Американский' },
  { value: '', label: 'Без варианта' },
]

const PARTS_OF_SPEECH = [
  'существительное',
  'глагол',
  'прилагательное',
  'наречие',
  'местоимение',
  'предлог',
  'союз',
]

const FIELD = 'flex flex-col gap-1 text-label font-semibold'
const INPUT =
  'min-h-11 w-full rounded-sm border border-outline bg-surface px-2 text-body font-normal text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong'
const ERROR = 'text-label font-bold text-primary-strong'

// Форма добавления карточки: вызывает onAdd, когда поля заполнены верно.
function CardForm({ onAdd }) {
  const [word, setWord] = useState('')
  const [language, setLanguage] = useState('English')
  const [accent, setAccent] = useState('US')
  const [transcription, setTranscription] = useState('')
  const [partOfSpeech, setPartOfSpeech] = useState('')
  const [translation, setTranslation] = useState('')
  const [example, setExample] = useState('')
  const [topic, setTopic] = useState('')
  const [errors, setErrors] = useState({})

  // Проверяет обязательные поля и возвращает сообщения об ошибках.
  function validate() {
    const found = {}
    if (word.trim() === '') found.word = 'Введите слово'
    if (transcription.trim() === '') found.transcription = 'Введите транскрипцию'
    if (partOfSpeech === '') found.partOfSpeech = 'Выберите часть речи'
    if (translation.trim() === '') found.translation = 'Введите перевод'
    if (example.trim() === '') found.example = 'Введите пример'
    return found
  }

  // Очищает все поля формы.
  function resetForm() {
    setWord('')
    setLanguage('English')
    setAccent('US')
    setTranscription('')
    setPartOfSpeech('')
    setTranslation('')
    setExample('')
    setTopic('')
    setErrors({})
  }

  // Отправка формы: проверка, добавление и очистка.
  function handleSubmit(e) {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const text = transcription.trim()
    onAdd({
      word: word.trim(),
      language,
      transcription: accent === '' ? text : `${accent} ${text}`,
      partOfSpeech,
      translation: translation.trim(),
      example: example.trim(),
      note: '',
      topic: topic.trim(),
    })
    resetForm()
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex min-w-0 flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-4 text-on-surface shadow-level1"
    >
      <h2 className="text-title font-bold">Добавить карточку</h2>

      <label className={FIELD}>
        Слово
        <input
          type="text"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          className={INPUT}
        />
        {errors.word && <span className={ERROR}>{errors.word}</span>}
      </label>

      <label className={FIELD}>
        Язык
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className={INPUT}
        >
          {LANGUAGES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <label className={FIELD}>
        Вариант произношения
        <select
          value={accent}
          onChange={(e) => setAccent(e.target.value)}
          className={INPUT}
        >
          {ACCENTS.map((item) => (
            <option key={item.label} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <label className={FIELD}>
        Транскрипция
        <input
          type="text"
          value={transcription}
          onChange={(e) => setTranscription(e.target.value)}
          className={INPUT}
        />
        {errors.transcription && (
          <span className={ERROR}>{errors.transcription}</span>
        )}
      </label>

      <label className={FIELD}>
        Часть речи
        <select
          value={partOfSpeech}
          onChange={(e) => setPartOfSpeech(e.target.value)}
          className={INPUT}
        >
          <option value="">Выберите…</option>
          {PARTS_OF_SPEECH.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        {errors.partOfSpeech && (
          <span className={ERROR}>{errors.partOfSpeech}</span>
        )}
      </label>

      <label className={FIELD}>
        Перевод
        <input
          type="text"
          value={translation}
          onChange={(e) => setTranslation(e.target.value)}
          className={INPUT}
        />
        {errors.translation && (
          <span className={ERROR}>{errors.translation}</span>
        )}
      </label>

      <label className={FIELD}>
        Пример
        <input
          type="text"
          value={example}
          onChange={(e) => setExample(e.target.value)}
          className={INPUT}
        />
        {errors.example && <span className={ERROR}>{errors.example}</span>}
      </label>

      <label className={FIELD}>
        Тематика (необязательно)
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className={INPUT}
        />
      </label>

      <button
        type="submit"
        className="min-h-11 cursor-pointer rounded-lg bg-secondary-container px-4 text-on-secondary-container font-bold"
      >
        Добавить
      </button>
    </form>
  )
}

export default CardForm
