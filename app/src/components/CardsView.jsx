import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import TagBar from './TagBar.jsx'
import Legend from './Legend.jsx'
import WordCard from './WordCard.jsx'
import WordDialog from './WordDialog.jsx'
import WordDeleteDialog from './WordDeleteDialog.jsx'
import { allTags, matchesQuery, matchesTag } from '@/lib/words.js'

// Подсказка, если новое слово скрыто выбранным тегом или поиском; иначе пустая строка.
function hiddenNote(card, activeTag, query) {
  if (!card) return ''
  const offTag = !matchesTag(card, activeTag)
  const offSearch = !matchesQuery(card, query)
  if (offTag && offSearch) return 'Добавлено вне выбранной темы и поиска — нажмите «Все» и «Сбросить», чтобы увидеть'
  if (offTag) return 'Добавлено вне выбранной темы — нажмите «Все», чтобы увидеть'
  if (offSearch) return 'Добавлено, но скрыто поиском — нажмите «Сбросить», чтобы увидеть'
  return ''
}

// Раздел «Карточки»: слова активной подборки, поиск, теги, добавление, изменение, удаление.
function CardsView({ cards, activeTag, lastLang, startAdding, onAdd, onUpdate, onDelete, onSelectTag }) {
  const [query, setQuery] = useState('')
  // Какое окно открыто: { type: 'add' | 'edit' | 'delete', card }.
  // Из панели подборки раздел открывается сразу с окном добавления.
  const [dialog, setDialog] = useState(startAdding ? { type: 'add', card: null } : null)
  // Id слова, которое только что добавили (для подсказки, если его не видно).
  const [addedId, setAddedId] = useState(null)

  const tags = allTags(cards)
  // Выбранного тега уже нет в подборке — показываем все слова.
  const currentTag = activeTag !== null && tags.includes(activeTag) ? activeTag : null
  const shown = cards.filter((card) => matchesTag(card, currentTag) && matchesQuery(card, query))
  const note = hiddenNote(cards.find((card) => card.id === addedId), currentTag, query)

  // Слово из окна в нынешнем виде; если его удалили в другой вкладке, окно не показываем.
  const dialogCard = dialog && dialog.card ? cards.find((card) => card.id === dialog.card.id) : null
  const isGone = Boolean(dialog && dialog.card) && !dialogCard

  // Закрывает открытое окно.
  function closeDialog() {
    setDialog(null)
  }

  // Сохраняет слово из окна (новое или изменённое) и закрывает его.
  function handleSave(fields) {
    if (dialog.type === 'edit') {
      onUpdate(dialog.card.id, fields)
    } else {
      setAddedId(onAdd(fields))
    }
    closeDialog()
  }

  // Удаляет слово после подтверждения и закрывает окно.
  function handleDelete(id) {
    onDelete(id)
    closeDialog()
  }

  return (
    <section aria-label="Слова подборки" className="flex flex-col gap-4">
      <Button
        type="button"
        onClick={() => setDialog({ type: 'add', card: null })}
        className="h-auto min-h-11 bg-primary-strong text-label text-surface-container hover:bg-primary-strong/90"
      >
        Добавить слово
      </Button>
      {note && (
        <p role="status" className="rounded-sm border-2 border-primary-strong bg-secondary-container px-4 py-2 text-label font-semibold text-on-secondary-container">
          {note}
        </p>
      )}
      <div className="flex gap-2">
        <Label htmlFor="search" className="sr-only">Поиск</Label>
        <Input
          id="search"
          type="search"
          value={query}
          placeholder="Поиск"
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 min-w-0 flex-1 border-outline bg-surface-container px-3 text-body text-on-surface"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => setQuery('')}
          className="h-auto min-h-11 border-outline bg-surface-container px-3 text-label text-on-surface hover:bg-secondary-container"
        >
          Сбросить
        </Button>
      </div>
      {tags.length > 0 && <TagBar tags={tags} activeTag={currentTag} onSelect={onSelectTag} />}
      {cards.length === 0 && <p className="py-6 text-center text-body">Добавьте первую карточку</p>}
      {cards.length > 0 && shown.length === 0 && <p className="py-6 text-center text-body">Ничего не найдено</p>}
      <Legend />
      <ul className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(340px,1fr))]">
        {shown.map((card) => (
          <li key={card.id}>
            <WordCard
              card={card}
              onEdit={(item) => setDialog({ type: 'edit', card: item })}
              onDelete={(item) => setDialog({ type: 'delete', card: item })}
            />
          </li>
        ))}
      </ul>
      {dialog && !isGone && dialog.type !== 'delete' && (
        <WordDialog
          card={dialogCard}
          deckCards={cards}
          defaultLang={lastLang}
          onSave={handleSave}
          onClose={closeDialog}
        />
      )}
      {dialog && !isGone && dialog.type === 'delete' && (
        <WordDeleteDialog card={dialogCard} onConfirm={handleDelete} onClose={closeDialog} />
      )}
    </section>
  )
}

export default CardsView
