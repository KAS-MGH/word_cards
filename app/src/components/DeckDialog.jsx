import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { deckNameError } from '@/lib/decks.js'

// Окно «Создать подборку» или «Переименовать» (если передана deck).
function DeckDialog({ deck, decks, onSave, onClose }) {
  const [name, setName] = useState(deck ? deck.name : '')
  const [error, setError] = useState('')
  const inputRef = useRef(null)
  const title = deck ? 'Переименовать подборку' : 'Создать подборку'

  // Проверяет название; при ошибке показывает её и ставит курсор в поле.
  function handleSubmit(e) {
    e.preventDefault()
    const cleanName = name.trim()
    const message = deckNameError(cleanName, decks, deck ? deck.id : null)
    if (message) {
      setError(message)
      inputRef.current.focus()
      return
    }
    onSave(cleanName)
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        // Нажатие мимо окна не закрывает его, чтобы не пропало набранное.
        onInteractOutside={(e) => e.preventDefault()}
        className="bg-surface-container text-on-surface"
      >
        <DialogHeader>
          <DialogTitle className="text-title">{title}</DialogTitle>
          <DialogDescription className="sr-only">Название подборки до 30 символов</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="deck-name" className="text-label">Название подборки</Label>
            <Input
              id="deck-name"
              ref={inputRef}
              value={name}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
              aria-invalid={error !== ''}
              aria-describedby={error ? 'deck-name-error' : undefined}
              className="h-11 border-outline bg-surface-container px-3 text-body text-on-surface"
            />
            {error && (
              <p id="deck-name-error" role="alert" className="text-label text-error">{error}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-auto min-h-11 flex-1 border-outline bg-surface-container text-label text-on-surface"
            >
              Отмена
            </Button>
            <Button
              type="submit"
              className="h-auto min-h-11 flex-1 bg-primary-strong text-label text-on-primary hover:bg-primary-strong/90"
            >
              {deck ? 'Сохранить' : 'Создать'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default DeckDialog
