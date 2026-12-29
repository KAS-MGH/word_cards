import { useState } from 'react'
import { Button } from '@/components/ui/button'
import DeckCard from './DeckCard.jsx'
import Legend from './Legend.jsx'
import DeckDialog from './DeckDialog.jsx'
import DeckDeleteDialog from './DeckDeleteDialog.jsx'
import { countProgress } from '@/lib/decks.js'

// Раздел «Подборка слов»: список подборок, создание, переименование, удаление.
function DecksView({ decks, cards, activeDeckId, onSelect, onCreate, onRename, onDelete }) {
  // Какое окно открыто: { type: 'create' | 'rename' | 'delete', deck }.
  const [dialog, setDialog] = useState(null)

  // Подборка из окна в нынешнем виде; если её удалили в другой вкладке, окно не показываем.
  const dialogDeck = dialog && dialog.deck ? decks.find((deck) => deck.id === dialog.deck.id) : null
  const isGone = Boolean(dialog && dialog.deck) && !dialogDeck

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
        Новая подборка
      </Button>
      <Legend />
      <ul className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
        {decks.map((deck) => (
          <li key={deck.id}>
            <DeckCard
              deck={deck}
              cards={cards.filter((card) => card.deck === deck.id)}
              counts={countProgress(cards, deck.id)}
              isActive={deck.id === activeDeckId}
              canDelete={decks.length > 1}
              onSelect={onSelect}
              onRename={(item) => setDialog({ type: 'rename', deck: item })}
              onDelete={(item) => setDialog({ type: 'delete', deck: item })}
            />
          </li>
        ))}
      </ul>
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
