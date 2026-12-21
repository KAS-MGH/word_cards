// Блок «О проекте» со ссылкой на репозиторий.
function AboutBlock() {
  return (
    <section
      aria-labelledby="about-title"
      className="mt-8 rounded-md border border-outline-variant bg-surface-container p-4 text-on-surface shadow-level1"
    >
      <h2 id="about-title" className="mb-2 text-title font-semibold">О проекте</h2>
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
        className="inline-flex min-h-11 items-center rounded-xs text-label font-semibold text-primary-strong underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Репозиторий на GitHub
      </a>
    </section>
  )
}

export default AboutBlock
