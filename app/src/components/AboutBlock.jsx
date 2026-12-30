import { useLayoutEffect, useRef, useState } from 'react'

// Блок «О проекте» внизу страницы; по умолчанию свёрнут, раскрываясь, растёт вверх.
function AboutBlock() {
  // Только в памяти: после F5 блок снова закрыт.
  const [isOpen, setOpen] = useState(false)
  const sectionRef = useRef(null)
  // Где на экране был нижний край блока в момент нажатия.
  const bottomBeforeToggle = useRef(null)

  // На длинной странице прокручиваем так, чтобы нижний край остался на месте, а блок вырос вверх.
  useLayoutEffect(() => {
    if (bottomBeforeToggle.current === null) return
    window.scrollBy(0, sectionRef.current.getBoundingClientRect().bottom - bottomBeforeToggle.current)
    bottomBeforeToggle.current = null
  }, [isOpen])

  // Открывает или закрывает блок.
  function toggle() {
    bottomBeforeToggle.current = sectionRef.current.getBoundingClientRect().bottom
    setOpen(!isOpen)
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="about-title"
      className="rounded-md border border-outline-variant bg-surface-container px-4 py-2 text-on-surface shadow-level1"
    >
      <h2 id="about-title" className="text-title font-semibold">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xs text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          О проекте
          <span aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
        </button>
      </h2>
      {isOpen && (
        <div className="pb-2 md:pr-16">
          <p className="mb-2 text-body text-on-surface-variant">
            Для тех, кто учит языки и хочет быстро пополнять словарный запас.
          </p>
          <ul className="mb-2 list-disc pl-6 text-body text-on-surface-variant">
            <li>Двусторонние карточки.</li>
            <li>Интервальное повторение.</li>
            <li>Подборки со своими словами, примерами и заметками — всё хранится в вашем браузере.</li>
          </ul>
          <a
            href="https://github.com/KAS-MGH/word_cards"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-xs text-label font-semibold text-link underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Репозиторий на GitHub
          </a>
        </div>
      )}
    </section>
  )
}

export default AboutBlock
