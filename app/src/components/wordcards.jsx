// Коды языков для озвучки по названию языка.
const SPEECH_LANGS = { English: 'en-US', Русский: 'ru-RU', Қазақша: 'kk-KZ' }

const CHIP =
  'inline-block rounded-sm border border-outline-variant bg-secondary-container px-2 py-1 text-label-sm text-on-secondary-container'

// Карточка одного слова: все данные приходят через props.
function WordCards({
  word,
  language,
  transcription,
  partOfSpeech,
  translation,
  example,
  note,
  topic,
  onDelete,
}) {
  // Произносит слово голосом браузера.
  function speakWord() {
    if (!window.speechSynthesis) return
    const utterance = new window.SpeechSynthesisUtterance(word)
    utterance.lang = SPEECH_LANGS[language] ?? ''
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
  }

  return (
    <article className="flex min-w-0 flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-4 text-on-surface shadow-level1 wrap-anywhere">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-title font-bold">{word}</h2>
        <span className={CHIP}>{language}</span>
        <span className="text-on-surface-variant">{transcription}</span>
        <span className={CHIP}>{partOfSpeech}</span>
        <button
          type="button"
          onClick={speakWord}
          className="ml-auto min-h-11 cursor-pointer rounded-sm border border-outline-variant bg-secondary-container px-4 py-2 text-body font-semibold text-on-secondary-container hover:bg-secondary-container/70 hover:shadow-level1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong"
        >
          🔊 Слушать
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="min-h-11 cursor-pointer rounded-sm border border-outline bg-surface px-4 py-2 text-body font-semibold text-on-surface hover:bg-secondary-container hover:shadow-level1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong"
        >
          Удалить
        </button>
      </div>

      <p>{translation}</p>

      {example && (
        <p className="border-l-4 border-primary pl-2 text-label text-on-surface-variant">
          {example}
        </p>
      )}

      {note && (
        <p className="border-l-4 border-outline pl-2 text-label whitespace-pre-wrap text-on-surface-variant">
          Заметка: {note}
        </p>
      )}

      {topic && (
        <div className="flex flex-wrap gap-2">
          <span className={CHIP}>{topic}</span>
        </div>
      )}
    </article>
  )
}

export default WordCards
