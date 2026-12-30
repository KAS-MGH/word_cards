import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { photoKey } from '@/lib/feedback.js'

// «Прикрепить фото» (необязательно): список имён с «Убрать» и ошибки под кнопкой.
function FeedbackPhoto({ photos, errors, onPick, onRemove }) {
  const inputRef = useRef(null)

  // Передаёт выбранные файлы и очищает поле, чтобы те же файлы можно было выбрать ещё раз.
  function handleChange(e) {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    onPick(files)
    e.target.value = ''
  }

  // Кнопка «Убрать»: убирает фото и возвращает курсор на выбор файла.
  function handleRemove(key) {
    onRemove(key)
    inputRef.current.focus()
  }

  return (
    <div className="flex flex-col gap-1">
      <Label className="relative min-h-11 cursor-pointer self-start rounded-sm border border-outline-variant bg-secondary-container px-4 py-2 text-label font-semibold text-on-secondary-container hover:bg-secondary-container/70 has-focus-visible:ring-3 has-focus-visible:ring-ring">
        Прикрепить фото
        <input
          ref={inputRef}
          id="feedback-photo"
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          aria-describedby={errors.length > 0 ? 'feedback-photo-error' : undefined}
          onChange={handleChange}
          className="sr-only"
        />
      </Label>
      {photos.length > 0 && (
        <ul className="flex flex-col gap-1">
          {photos.map((photo) => (
            <li key={photoKey(photo)} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 text-label text-on-surface-variant wrap-anywhere">{photo.name}</span>
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleRemove(photoKey(photo))}
                aria-label={`Убрать ${photo.name}`}
                className="h-auto min-h-11 rounded-sm border-outline px-4 text-label font-semibold"
              >
                Убрать
              </Button>
            </li>
          ))}
        </ul>
      )}
      {errors.length > 0 && (
        <div id="feedback-photo-error" role="alert" className="text-label font-semibold wrap-anywhere text-error">
          {errors.map((error) => (
            <p key={error}>{error}</p>
          ))}
        </div>
      )}
    </div>
  )
}

export default FeedbackPhoto
