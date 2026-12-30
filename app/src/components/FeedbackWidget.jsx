import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import FeedbackForm from './FeedbackForm.jsx'

const HEADER_BUTTON = 'size-11 flex-none rounded-sm text-title font-semibold text-on-surface-variant hover:bg-secondary-container'

// Круглая кнопка «Обратная связь» и окно с формой поверх раздела.
// Свёрнутое окно только спрятано, поэтому введённое остаётся; «✕» пересоздаёт форму пустой.
function FeedbackWidget() {
  const [isOpen, setOpen] = useState(false)
  const [formNumber, setFormNumber] = useState(0)
  const toggleRef = useRef(null)

  // Кнопка «_»: прячет окно и возвращает курсор на круглую кнопку.
  function minimize() {
    setOpen(false)
    toggleRef.current.focus()
  }

  // Кнопка «✕»: прячет окно и очищает форму.
  function close() {
    minimize()
    setFormNumber(formNumber + 1)
  }

  return (
    <>
      {/* До 660px кнопка в нижнем меню, 660–767px — над меню, от 768px — в углу, над «О проекте». */}
      <Button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen(!isOpen)}
        aria-label="Обратная связь"
        title="Обратная связь"
        aria-expanded={isOpen}
        aria-controls="feedback"
        className="fixed right-2 bottom-2.5 z-20 size-14 rounded-full bg-primary-strong text-on-primary shadow-level3 hover:bg-primary-strong/90 max-[360px]:right-1 max-[360px]:bottom-3.5 max-[360px]:size-12 min-[660px]:max-md:right-4 min-[660px]:max-md:bottom-26 md:right-6 md:bottom-24"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19zM14 7l3 3" />
        </svg>
      </Button>
      <section
        id="feedback"
        role="dialog"
        aria-labelledby="feedback-title"
        hidden={!isOpen}
        className="fixed inset-x-2 bottom-26 z-20 flex max-h-[calc(100dvh-112px)] flex-col overflow-hidden rounded-md border border-outline bg-surface-container text-on-surface shadow-level3 min-[660px]:max-md:bottom-42 min-[660px]:max-md:max-h-[calc(100dvh-176px)] md:right-6 md:bottom-40 md:left-auto md:max-h-[calc(100dvh-176px)] md:w-90"
      >
        <div className="flex items-center gap-1 py-1 pr-1 pl-3">
          <h2 id="feedback-title" className="min-w-0 flex-1 text-title font-semibold">Обратная связь</h2>
          <Button type="button" variant="ghost" onClick={minimize} aria-label="Свернуть" title="Свернуть" className={HEADER_BUTTON}>
            _
          </Button>
          <Button type="button" variant="ghost" onClick={close} aria-label="Закрыть" title="Закрыть" className={HEADER_BUTTON}>
            ✕
          </Button>
        </div>
        <FeedbackForm key={formNumber} />
      </section>
    </>
  )
}

export default FeedbackWidget
