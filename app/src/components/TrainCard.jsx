import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import LevelMarker from './LevelMarker.jsx'
import LevelChange from './LevelChange.jsx'
import ExampleText from './ExampleText.jsx'
import { POS, accentLabel, labelOf } from '@/lib/words.js'
import { NO_VOICE_TEXT, speak } from '@/lib/speech.js'

// Карточка тренировки: одна сторона. Пример, заметка и озвучка — только рядом со словом.
// levelChange — смена уровня после ответа ({ from, to }), пока играет анимация.
function TrainCard({ card, reverse, flipped, levelChange, onFlip, cardRef }) {
  // Сообщение «нет голоса»; пропадает через 3 секунды.
  const [voiceMessage, setVoiceMessage] = useState('')
  const wordVisible = reverse ? flipped : !flipped
  const text = wordVisible ? card.word : card.translation
  const label = wordVisible ? 'Слово' : 'Перевод'
  const posLabel = card.pos ? labelOf(POS, card.pos) : ''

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
    <div className="flex flex-col gap-4">
      {voiceMessage && (
        <p role="status" className="rounded-sm bg-secondary-container px-3 py-2 text-label font-semibold text-on-secondary-container">
          {voiceMessage}
        </p>
      )}
      <button
        ref={cardRef}
        type="button"
        onClick={onFlip}
        aria-live="polite"
        className={`relative flex min-h-45 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-outline-variant p-4 text-on-surface shadow-level1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong ${
          flipped ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container'
        }`}
      >
        {(wordVisible || levelChange) && (
          <span className="absolute top-2 left-2 leading-none">
            {levelChange ? (
              <LevelChange from={levelChange.from} to={levelChange.to} size={32} />
            ) : (
              <LevelMarker level={card.box} size={32} />
            )}
          </span>
        )}
        <span className="text-label text-on-surface-variant">{label}</span>
        <span className="text-center text-headline wrap-anywhere">{text}</span>
        {wordVisible && (card.transcription || posLabel) && (
          <span className="flex flex-wrap items-center justify-center gap-2">
            {card.transcription && (
              <span className="text-on-surface-variant wrap-anywhere">
                {card.accent ? `${accentLabel(card.accent)} ` : ''}
                {card.transcription}
              </span>
            )}
            {posLabel && <Badge className="bg-surface-container text-on-secondary-container">{posLabel}</Badge>}
          </span>
        )}
        {wordVisible && card.example && (
          <span className="mt-2 flex w-full flex-col items-center gap-2 border-t border-outline-variant pt-2">
            <span className="text-label text-on-surface-variant">Пример</span>
            <ExampleText example={card.example} word={card.word} />
          </span>
        )}
        {wordVisible && card.note && (
          <span className="mt-2 flex w-full flex-col items-center gap-2 border-t border-outline-variant pt-2">
            <span className="text-label text-on-surface-variant">Заметка</span>
            <span className="text-center text-body whitespace-pre-wrap wrap-anywhere">{card.note}</span>
          </span>
        )}
      </button>
      {wordVisible && (
        <Button
          type="button"
          variant="outline"
          onClick={handleSpeak}
          className="h-auto min-h-11 w-full border-outline bg-surface-container px-3 text-label text-on-surface hover:bg-secondary-container"
        >
          🔊 Слушать
        </Button>
      )}
    </div>
  )
}

export default TrainCard
