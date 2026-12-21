import { useState } from 'react'
import { Button } from '@/components/ui/button'
import DeckCard from './DeckCard.jsx'
import DeckDialog from './DeckDialog.jsx'
import DeckDeleteDialog from './DeckDeleteDialog.jsx'
import { countProgress } from '@/lib/decks.js'

// Раздел «Подборка слов»: список подборок, создание, переименование, удаление.
function DecksView({ decks, cards, activeDeckId, onSelect, onCreate, onRename, onDelete }) {
  // Какое окно открыто: { type: 'create' | 'rename' | 'delete', deck }.
  const [dialog, setDialog] = useState(null)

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
        onClick={() => setDialog({ type: 'create', deck: null })}
        className="h-auto min-h-11 bg-primary-strong text-label text-surface-container hover:bg-primary-strong/90"
      >
        Новая подборка
      </Button>
      <ul className="flex flex-col gap-4">
        {decks.map((deck) => (
          <li key={deck.id}>
            <DeckCard
              deck={deck}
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
      {dialog && dialog.type !== 'delete' && (
        <DeckDialog deck={dialog.deck} decks={decks} onSave={handleSave} onClose={closeDialog} />
      )}
      {dialog && dialog.type === 'delete' && (
        <DeckDeleteDialog
          deck={dialog.deck}
          cardCount={countProgress(cards, dialog.deck.id).total}
          onConfirm={handleDelete}
          onClose={closeDialog}
        />
      )}
    </section>
  )
}

export default DecksView
