import { useState } from 'react'
import { Button } from '@/components/ui/button'
import DeckCard from './DeckCard.jsx'
import DeckPanel from './DeckPanel.jsx'
import Legend from './Legend.jsx'
import DeckDialog from './DeckDialog.jsx'
import DeckDeleteDialog from './DeckDeleteDialog.jsx'
import { countProgress } from '@/lib/decks.js'

// Раздел «Подборка слов»: список подборок, создание, переименование, удаление.
function DecksView({
  decks,
  cards,
  activeDeckId,
  isPanelOpen,
  onOpenPanel,
  onClosePanel,
  onAddWord,
  onStartTrain,
  onCreate,
  onRename,
  onDelete,
}) {
  // Какое окно открыто: { type: 'create' | 'rename' | 'delete', deck }.
  const [dialog, setDialog] = useState(null)

  // Подборка из окна в нынешнем виде; если её удалили в другой вкладке, окно не показываем.
  const dialogDeck = dialog && dialog.deck ? decks.find((deck) => deck.id === dialog.deck.id) : null
  const isGone = Boolean(dialog && dialog.deck) && !dialogDeck

  const activeDeck = decks.find((deck) => deck.id === activeDeckId)

  // Закрывает открытое окно.
  function closeDialog() {
    setDialog(null)
  }

  // Сохраняет название из окна и закрывает его.
  function handleSave(name) {
    if (dialog.type === 'rename') onRename(dialog.deck.id, name)
    else onCreate(name)
    closeDialog()
  }

  // Удаляет подборку после подтверждения и закрывает окно.
  function handleDelete(id) {
    onDelete(id)
    closeDialog()
  }

  return (
    <section aria-label="Подборки" className="flex flex-col gap-4">
      <Button
        type="button"
        size="xl"
        onClick={() => setDialog({ type: 'create', deck: null })}
      >
        Создать подборку
      </Button>
      <Legend />
      {/* Открытая панель: на компьютере — колонка справа, на телефоне — поверх низа экрана. */}
      <div className={isPanelOpen ? 'md:grid md:grid-cols-[minmax(0,1fr)_340px] md:items-start md:gap-4' : ''}>
        <ul
          className={`grid grid-cols-1 items-start gap-4 ${
            isPanelOpen ? 'lg:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {decks.map((deck) => (
            <li key={deck.id}>
              <DeckCard
                deck={deck}
                cards={cards.filter((card) => card.deck === deck.id)}
                counts={countProgress(cards, deck.id)}
                isActive={deck.id === activeDeckId}
                onOpen={onOpenPanel}
              />
            </li>
          ))}
        </ul>
        {isPanelOpen && (
          <DeckPanel
            deck={activeDeck}
            cards={cards.filter((card) => card.deck === activeDeck.id)}
            counts={countProgress(cards, activeDeck.id)}
            canDelete={decks.length > 1}
            onClose={onClosePanel}
            onAddWord={onAddWord}
            onStartTrain={onStartTrain}
            onRename={(item) => setDialog({ type: 'rename', deck: item })}
            onDelete={(item) => setDialog({ type: 'delete', deck: item })}
          />
        )}
      </div>
      {dialog && !isGone && dialog.type !== 'delete' && (
        <DeckDialog deck={dialogDeck} decks={decks} onSave={handleSave} onClose={closeDialog} />
      )}
      {dialog && !isGone && dialog.type === 'delete' && (
        <DeckDeleteDialog
          deck={dialogDeck}
          cardCount={countProgress(cards, dialogDeck.id).total}
          onConfirm={handleDelete}
          onClose={closeDialog}
        />
      )}
    </section>
  )
}

export default DecksView
