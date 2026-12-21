import { useEffect, useState } from 'react'
import NavMenu from './components/NavMenu.jsx'
import DecksView from './components/DecksView.jsx'
import TrainView from './components/TrainView.jsx'
import CardsView from './components/CardsView.jsx'
import { loadData, loadSettings, saveData, saveSettings } from './lib/storage.js'

const TITLES = { decks: 'Подборки', train: 'Тренировка', cards: 'Карточки' }

// Страница: данные из localStorage, меню и выбранный раздел.
function App() {
  // Карточки и подборки: единственный источник данных.
  const [data] = useState(loadData)
  // Настройки и выбранный раздел (запоминаются после перезагрузки).
  const [settings, setSettings] = useState(loadSettings)

  useEffect(() => saveData(data), [data])
  useEffect(() => saveSettings(settings), [settings])

  // Открывает раздел и запоминает его.
  function changeTab(tab) {
    setSettings({ ...settings, tab })
  }

  return (
    <div className="flex min-h-screen flex-col-reverse bg-surface font-sans text-body text-on-surface md:flex-row">
      <NavMenu activeTab={settings.tab} onChange={changeTab} />
      <main className="mx-auto w-full min-w-0 max-w-180 flex-1 p-4 pb-24 md:pb-4">
        <h1 className="mb-4 text-headline font-bold wrap-anywhere">{TITLES[settings.tab]}</h1>
        {settings.tab === 'decks' && <DecksView deckCount={data.decks.length} />}
        {settings.tab === 'train' && <TrainView />}
        {settings.tab === 'cards' && <CardsView cardCount={data.cards.length} />}
      </main>
    </div>
  )
}

export default App
