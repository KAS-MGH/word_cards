import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import LevelMarker from './LevelMarker.jsx'
import ExampleText from './ExampleText.jsx'
import { LANGS, POS, accentLabel, labelOf, tagsOf } from '@/lib/words.js'
import { NO_VOICE_TEXT, speak } from '@/lib/speech.js'

const ACTION_BUTTON = 'h-auto min-h-11 flex-1 border-outline bg-surface-container px-3 text-label text-on-surface hover:bg-secondary-container'

// Карточка слова: слово, перевод, пример (только вместе со словом), теги и кнопки.
function WordCard({ card, onEdit, onDelete }) {
  // Сообщение «нет голоса» над словом; пропадает через 3 секунды.
  const [voiceMessage, setVoiceMessage] = useState('')
  const langLabel = card.lang ? labelOf(LANGS, card.lang) : ''
  const posLabel = card.pos ? labelOf(POS, card.pos) : ''
  const tags = tagsOf(card)

  useEffect(() => {
    if (!voiceMessage) return undefined
    const timer = setTimeout(() => setVoiceMessage(''), 3000)
    return () => clearTimeout(timer)
  }, [voiceMessage])

  // Озвучивает слово; без голоса показывает сообщение.
  function handleSpeak() {
    speak(card, () => setVoiceMessage(NO_VOICE_TEXT))
  }

  return (
    <Card className="bg-surface-container text-on-surface">
      <CardContent className="flex flex-col gap-2">
        {voiceMessage && (
          <p role="status" className="rounded-sm bg-secondary-container px-3 py-2 text-label font-semibold text-on-secondary-container">
            {voiceMessage}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <LevelMarker level={card.box} />
          <b className="text-title font-bold wrap-anywhere">{card.word}</b>
          {langLabel && <Badge className="bg-secondary-container text-on-secondary-container">{langLabel}</Badge>}
          {card.transcription && (
            <span className="text-label text-on-surface-variant wrap-anywhere">
              {card.accent ? `${accentLabel(card.accent)} ` : ''}
              {card.transcription}
            </span>
          )}
          {posLabel && <Badge className="bg-secondary-container text-on-secondary-container">{posLabel}</Badge>}
          <Button
            type="button"
            variant="outline"
            onClick={handleSpeak}
            className="ml-auto h-auto min-h-11 border-outline bg-surface-container px-3 text-label text-on-surface hover:bg-secondary-container"
          >
            🔊 Слушать
          </Button>
        </div>
        <p className="text-body wrap-anywhere">{card.translation}</p>
        {card.example && <ExampleText example={card.example} word={card.word} />}
        {card.note && (
          <p className="border-l-4 border-outline pl-2 text-label whitespace-pre-wrap text-on-surface-variant wrap-anywhere">
            Заметка: {card.note}
          </p>
        )}
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Теги">
            {tags.map((tag) => (
              <li key={tag}>
                <Badge className="bg-secondary-container text-on-secondary-container">{tag}</Badge>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => onEdit(card)} className={ACTION_BUTTON}>
            Изменить
          </Button>
          <Button type="button" variant="outline" onClick={() => onDelete(card)} className={ACTION_BUTTON}>
            Удалить
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default WordCard
