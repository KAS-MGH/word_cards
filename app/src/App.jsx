import { useState } from 'react'
import WordCards from './components/wordcards.jsx'
import CardForm from './components/CardForm.jsx'

// Примеры слов для списка карточек.
const WORDS = [
  {
    id: 1,
    word: 'do',
    language: 'English',
    transcription: 'US /duː/',
    partOfSpeech: 'глагол',
    translation: 'делать',
    example: 'do it yourself',
    note: 'do, does',
    topic: 'action',
  },
  {
    id: 2,
    word: 'book',
    language: 'English',
    transcription: 'US /bʊk/',
    partOfSpeech: 'существительное',
    translation: 'книга',
    example: 'read a book',
    note: 'book, books',
    topic: 'study',
  },
  {
    id: 3,
    word: 'өзен',
    language: 'Қазақша',
    transcription: '/ɵˈzen/',
    partOfSpeech: 'существительное',
    translation: 'река',
    example: 'Үлкен өзен ағып жатыр.',
    note: 'өзен — өзендер',
    topic: 'табиғат',
  },
  {
    id: 4,
    word: 'day',
    language: 'English',
    transcription: 'US /deɪ/',
    partOfSpeech: 'существительное',
    translation: 'день',
    example: 'Today is a good day',
    note: 'day, days',
    topic: 'time',
  },
]

// Страница: заголовок и список карточек.
function App() {
  // Показан ли список карточек сейчас.
  const [isVisible, setIsVisible] = useState(false)
  // Список карточек: единственный источник данных.
  const [cards, setCards] = useState(WORDS)

  // Добавляет новую карточку в конец списка (новый массив, id — следующий).
  function addCard(newCard) {
    const nextId = cards.reduce((max, card) => Math.max(max, card.id), 0) + 1
    setCards([...cards, { ...newCard, id: nextId }])
  }

  // Удаляет карточку по id: оставляет в новом массиве все остальные.
  function deleteCard(id) {
    setCards(cards.filter((card) => card.id !== id))
  }

  return (
    <main className="mx-auto flex w-full max-w-180 flex-col gap-4 p-4">
      <h1 className="text-headline font-bold wrap-anywhere">
        Word cards на React
      </h1>

      <button
        type="button"
        onClick={() => setIsVisible(!isVisible)}
        className="min-h-11 rounded-lg bg-secondary-container px-4 text-on-secondary-container font-bold"
      >
        {isVisible ? 'Скрыть карточки' : 'Показать карточки'}
      </button>

      <CardForm onAdd={addCard} />

      <p className="text-body font-bold">Всего: {cards.length} карточек</p>

      {isVisible &&
        cards.map((card) => (
          <WordCards
            key={card.id}
            word={card.word}
            language={card.language}
            transcription={card.transcription}
            partOfSpeech={card.partOfSpeech}
            translation={card.translation}
            example={card.example}
            note={card.note}
            topic={card.topic}
            onDelete={() => deleteCard(card.id)}
          />
        ))}
    </main>
  )
}

export default App