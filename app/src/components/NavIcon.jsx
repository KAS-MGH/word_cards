// Рисунки значков меню — те же, что в старой странице.
const ICONS = {
  // Папка.
  decks: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  // Карточка со строками.
  train: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 10h10M7 14h6" />
    </>
  ),
  // Стопка карточек.
  cards: (
    <>
      <rect x="4" y="3" width="13" height="17" rx="2" />
      <path d="M8 8h5M8 12h5M20 7v13a1 1 0 0 1-1 1H8" />
    </>
  ),
}

// Значок пункта меню; скрыт от программ чтения с экрана.
function NavIcon({ name }) {
  return (
    <svg
      className="size-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  )
}

export default NavIcon
