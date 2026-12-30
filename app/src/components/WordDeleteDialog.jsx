import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

// Окно подтверждения удаления слова.
function WordDeleteDialog({ card, onConfirm, onClose }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="bg-surface-container text-on-surface">
        <DialogHeader>
          <DialogTitle className="text-title wrap-anywhere">Удалить слово «{card.word}»?</DialogTitle>
          <DialogDescription className="text-label text-on-surface-variant">
            Карточка будет удалена. Это нельзя отменить.
          </DialogDescription>
        </DialogHeader>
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
            type="button"
            onClick={() => onConfirm(card.id)}
            className="h-auto min-h-11 flex-1 bg-destructive text-label text-on-primary hover:bg-destructive/90"
          >
            Да, удалить
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default WordDeleteDialog
