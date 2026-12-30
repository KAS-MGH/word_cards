import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LANGS, POS, parseTags, tagsOf, transcriptionVariants, wordFormError } from '@/lib/words.js'

const FIELD = 'h-11 border-outline bg-surface-container px-3 text-body text-on-surface'
const NATIVE_FIELD =
  'min-h-11 w-full rounded-lg border border-outline bg-surface-container px-3 py-2 text-body text-on-surface outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive'

// Подпись, поле и текст ошибки под ним.
function Field({ id, label, error, children }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-label">{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-label text-error">{error}</p>
      )}
    </div>
  )
}

// Окно «Добавить слово» или «Изменить слово» (если передана card).
function WordDialog({ card, deckCards, defaultLang, onSave, onClose }) {
  const [form, setForm] = useState({
    word: card ? card.word : '',
    lang: card ? card.lang || '' : defaultLang,
    transcription: card ? card.transcription || '' : '',
    accent: card ? card.accent || '' : '',
    pos: card ? card.pos || '' : '',
    translation: card ? card.translation : '',
    example: card ? card.example || '' : '',
    note: card ? card.note || '' : '',
    tags: card ? tagsOf(card).join(', ') : '',
  })
  // Ошибка формы: { field: 'word' | 'translation', message }.
  const [error, setError] = useState(null)
  const wordRef = useRef(null)
  const translationRef = useRef(null)
  const variants = transcriptionVariants(form.word, form.lang)

  // Меняет одно поле формы, остальные не трогает.
  function setField(name, value) {
    setForm({ ...form, [name]: value })
  }

  // Подставляет вариант транскрипции из словаря вместе с акцентом.
  function pickVariant(variant) {
    setForm({ ...form, transcription: variant.transcription, accent: variant.accent })
  }

  // Проверяет форму; при ошибке показывает её и ставит курсор в поле, иначе сохраняет.
  function handleSubmit(e) {
    e.preventDefault()
    const fields = {
      ...form,
      word: form.word.trim(),
      translation: form.translation.trim(),
      example: form.example.trim(),
      transcription: form.transcription.trim(),
      note: form.note.trim(),
      tags: parseTags(form.tags),
    }
    const found = wordFormError(fields, deckCards, card ? card.id : null)
    if (found) {
      setError(found)
      const target = found.field === 'word' ? wordRef : translationRef
      target.current.focus()
      return
    }
    onSave(fields)
  }

  const wordError = error && error.field === 'word' ? error.message : ''
  const translationError = error && error.field === 'translation' ? error.message : ''

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        // Нажатие мимо окна не закрывает его, чтобы не пропало набранное.
        onInteractOutside={(e) => e.preventDefault()}
        className="max-h-[90dvh] overflow-y-auto bg-surface-container text-on-surface sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="text-title">{card ? 'Изменить слово' : 'Добавить слово'}</DialogTitle>
          <DialogDescription className="sr-only">Слово, перевод и необязательные поля</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate autoComplete="off" className="flex flex-col gap-4">
          <Field id="word-word" label="Слово" error={wordError}>
            <Input
              id="word-word"
              ref={wordRef}
              value={form.word}
              maxLength={100}
              onChange={(e) => setField('word', e.target.value)}
              aria-invalid={wordError !== ''}
              aria-describedby={wordError ? 'word-word-error' : undefined}
              className={FIELD}
            />
          </Field>
          <Field id="word-lang" label="Язык слова">
            <select
              id="word-lang"
              value={form.lang}
              onChange={(e) => setField('lang', e.target.value)}
              className={NATIVE_FIELD}
            >
              {LANGS.map((lang) => (
                <option key={lang[0]} value={lang[0]}>{lang[1]}</option>
              ))}
            </select>
          </Field>
          <Field id="word-transcription" label="Транскрипция">
            <Input
              id="word-transcription"
              value={form.transcription}
              maxLength={100}
              onChange={(e) => setForm({ ...form, transcription: e.target.value, accent: '' })}
              className={FIELD}
            />
            {variants.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {variants.map((variant) => (
                  <Button
                    key={variant.label}
                    type="button"
                    variant="outline"
                    onClick={() => pickVariant(variant)}
                    className="h-auto min-h-11 border-outline bg-secondary-container px-3 text-label text-on-secondary-container"
                  >
                    {variant.label}
                  </Button>
                ))}
              </div>
            )}
          </Field>
          <Field id="word-pos" label="Часть речи">
            <select
              id="word-pos"
              value={form.pos}
              onChange={(e) => setField('pos', e.target.value)}
              className={NATIVE_FIELD}
            >
              {POS.map((pos) => (
                <option key={pos[0]} value={pos[0]}>{pos[1]}</option>
              ))}
            </select>
          </Field>
          <Field id="word-translation" label="Перевод" error={translationError}>
            <Input
              id="word-translation"
              ref={translationRef}
              value={form.translation}
              maxLength={200}
              onChange={(e) => setField('translation', e.target.value)}
              aria-invalid={translationError !== ''}
              aria-describedby={translationError ? 'word-translation-error' : undefined}
              className={FIELD}
            />
          </Field>
          <Field id="word-example" label="Пример (необязательно)">
            <Input
              id="word-example"
              value={form.example}
              maxLength={300}
              onChange={(e) => setField('example', e.target.value)}
              className={FIELD}
            />
          </Field>
          <Field id="word-note" label="Моя заметка (необязательно)">
            <textarea
              id="word-note"
              value={form.note}
              rows={2}
              maxLength={1000}
              onChange={(e) => setField('note', e.target.value)}
              className={`${NATIVE_FIELD} resize-y`}
            />
          </Field>
          <Field id="word-tags" label="Теги через запятую (необязательно)">
            <Input
              id="word-tags"
              value={form.tags}
              maxLength={200}
              onChange={(e) => setField('tags', e.target.value)}
              className={FIELD}
            />
          </Field>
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
              {card ? 'Сохранить' : 'Добавить'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default WordDialog
