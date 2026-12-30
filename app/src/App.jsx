import { useEffect, useLayoutEffect, useState } from 'react'
import NavMenu from './components/NavMenu.jsx'
import AboutBlock from './components/AboutBlock.jsx'
import DecksView from './components/DecksView.jsx'
import TrainView from './components/TrainView.jsx'
import CardsView from './components/CardsView.jsx'
import SelectedDeck from './components/SelectedDeck.jsx'
import FeedbackWidget from './components/FeedbackWidget.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import { countProgress, findActiveDeck, makeDeckId } from './lib/decks.js'
import { allTags, createCardRecord } from './lib/words.js'
import { applyAnswer } from './lib/leitner.js'
import {
  KEY,
  SETTINGS_KEY,
  changedSettings,
  loadData,
  loadSettings,
  saveData,
  saveSettings,
} from './lib/storage.js'

const TITLES = { decks: 'Подборки', train: 'Тренировка', cards: 'Карточки' }

// Страница: данные из localStorage, меню и выбранный раздел.
function App() {
  // Карточки и подборки: единственный источник данных.
  const [data, setData] = useState(loadData)
  // Настройки и выбранный раздел (запоминаются после перезагрузки).
  const [settings, setSettings] = useState(loadSettings)

  // Панель подборки и просьба открыть окно добавления — только в памяти, после F5 закрыты.
  const [isPanelOpen, setPanelOpen] = useState(false)
  const [startAdding, setStartAdding] = useState(false)

  useEffect(() => saveData(data), [data])
  useEffect(() => saveSettings(settings), [settings])

  // Класс dark на всей странице: темнеют и окна, которые рисуются вне #root.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark')
  }, [settings.theme])

  // Данные или настройки изменили в другой вкладке: берём свежие, чтобы не затереть их при сохранении.
  useEffect(() => {
    function reloadData(e) {
      if (e.key === KEY || e.key === null) setData(loadData())
      if (e.key === SETTINGS_KEY) {
        const changed = changedSettings(e.oldValue, e.newValue)
        // Изменился только чужой раздел — не сохраняем, иначе вкладки переписывают друг друга по кругу.
        if (Object.keys(changed).length > 0) setSettings((current) => ({ ...current, ...changed }))
      }
    }
    window.addEventListener('storage', reloadData)
    return () => window.removeEventListener('storage', reloadData)
  }, [])

  // Открывает раздел и запоминает его.
  function changeTab(tab) {
    setStartAdding(false)
    setSettings({ ...settings, tab })
  }

  const activeDeck = findActiveDeck(data.decks, settings.activeDeck)

  // Выбирает подборку и открывает её панель; в другой подборке тег-фильтр сбрасывается.
  function openPanel(id) {
    if (id !== activeDeck.id) setSettings({ ...settings, activeDeck: id, activeTag: null })
    setPanelOpen(true)
  }

  // Из панели: открывает «Карточки» с окном добавления слова.
  function addWordFromPanel() {
    changeTab('cards')
    setStartAdding(true)
  }

  // Добавляет подборку с новым id и делает её активной.
  function createDeck(name) {
    const deck = { id: makeDeckId(), name }
    setData({ ...data, decks: [...data.decks, deck] })
    setSettings({ ...settings, activeDeck: deck.id })
  }

  // Меняет название подборки.
  function renameDeck(id, name) {
    setData({ ...data, decks: data.decks.map((deck) => (deck.id === id ? { ...deck, name } : deck)) })
  }

  // Удаляет подборку вместе с карточками; последнюю удалить нельзя.
  function deleteDeck(id) {
    if (data.decks.length < 2) return
    const decks = data.decks.filter((deck) => deck.id !== id)
    setData({ ...data, decks, cards: data.cards.filter((card) => card.deck !== id) })
    setPanelOpen(false)
    if (activeDeck.id === id) setSettings({ ...settings, activeDeck: decks[0].id })
  }

  const deckCards = data.cards.filter((card) => card.deck === activeDeck.id)

  // Выбранного тега в подборке больше нет — забываем его, иначе он включится сам, когда появится снова.
  if (settings.activeTag !== null && !allTags(deckCards).includes(settings.activeTag)) {
    setSettings({ ...settings, activeTag: null })
  }

  // Добавляет слово в активную подборку, запоминает язык; возвращает id новой карточки.
  function addCard(fields) {
    const card = createCardRecord(fields, activeDeck.id, data.step)
    setData({ ...data, cards: [...data.cards, card] })
    setSettings({ ...settings, lastLang: fields.lang })
    return card.id
  }

  // Меняет поля слова; уровень и история остаются.
  function updateCard(id, fields) {
    const changed = { ...fields, accent: fields.transcription ? fields.accent : '' }
    setData({ ...data, cards: data.cards.map((card) => (card.id === id ? { ...card, ...changed } : card)) })
  }

  // Удаляет слово.
  function deleteCard(id) {
    setData({ ...data, cards: data.cards.filter((card) => card.id !== id) })
  }

  // Записывает ответ «Знаю» / «Не знаю»: новый уровень, дата, счётчики, история.
  function answerCard(id, known, wasFailed, repeat) {
    setData({
      ...data,
      cards: data.cards.map((card) => (card.id === id ? applyAnswer(card, known, wasFailed, repeat) : card)),
    })
  }

  // Меняет направление карточки тренировки.
  function toggleReverse() {
    setSettings({ ...settings, reverse: !settings.reverse })
  }

  // Переключает светлый и тёмный фон.
  function toggleTheme() {
    setSettings({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' })
  }

  // Выбирает тег-фильтр (null — «Все»).
  function selectTag(tag) {
    setSettings({ ...settings, activeTag: tag })
  }

  return (
    <div className="flex min-h-screen flex-col-reverse bg-surface font-sans text-body text-on-surface md:flex-row">
      <NavMenu activeTab={settings.tab} onChange={changeTab} />
      {/* Все разделы на всю ширину рядом с меню; узкой остаётся только тренировочная часть. */}
      <main
        className={`flex w-full min-w-0 flex-1 flex-col p-4 pb-28 md:pb-4 min-[660px]:max-md:pr-22 md:px-6 lg:px-8 ${
          settings.tab === 'decks' && isPanelOpen ? 'max-md:pb-[calc(50vh+112px)]' : ''
        }`}
      >
        <header className="mb-4 flex items-center gap-2">
          <h1 className="min-w-0 flex-1 text-headline font-bold wrap-anywhere">{TITLES[settings.tab]}</h1>
          <ThemeToggle theme={settings.theme} onToggle={toggleTheme} />
        </header>
        {settings.tab !== 'decks' && (
          <SelectedDeck deck={activeDeck} counts={countProgress(data.cards, activeDeck.id)} />
        )}
        {settings.tab === 'decks' && (
          <DecksView
            decks={data.decks}
            cards={data.cards}
            activeDeckId={activeDeck.id}
            isPanelOpen={isPanelOpen}
            onOpenPanel={openPanel}
            onClosePanel={() => setPanelOpen(false)}
            onAddWord={addWordFromPanel}
            onStartTrain={() => changeTab('train')}
            onCreate={createDeck}
            onRename={renameDeck}
            onDelete={deleteDeck}
          />
        )}
        {settings.tab === 'train' && (
          // Карточка и всё к ней — по центру, не шире 720px.
          <div className="mx-auto w-full max-w-180">
            <TrainView
              key={`${activeDeck.id}|${settings.activeTag}`}
              cards={deckCards}
              deck={activeDeck}
              activeTag={settings.activeTag}
              reverse={settings.reverse}
              onAnswer={answerCard}
              onToggleReverse={toggleReverse}
              onSelectTag={selectTag}
            />
          </div>
        )}
        {settings.tab === 'cards' && (
          <CardsView
            cards={deckCards}
            activeTag={settings.activeTag}
            lastLang={settings.lastLang}
            startAdding={startAdding}
            onAdd={addCard}
            onUpdate={updateCard}
            onDelete={deleteCard}
            onSelectTag={selectTag}
          />
        )}
        {/* Прижимает «О проекте» к низу страницы, когда содержимого мало. */}
        <div className="mt-auto pt-8">
          <AboutBlock />
        </div>
      </main>
      <FeedbackWidget />
    </div>
  )
}

export default App
