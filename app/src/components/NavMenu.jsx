import { Button } from '@/components/ui/button'
import NavIcon from './NavIcon.jsx'

const ITEMS = [
  { id: 'decks', label: 'Подборка слов' },
  { id: 'train', label: 'Тренировка' },
  { id: 'cards', label: 'Карточки' },
]

// Меню разделов: внизу на телефоне, слева на компьютере.
function NavMenu({ activeTab, onChange }) {
  return (
    <nav
      aria-label="Разделы"
      className="fixed inset-x-0 bottom-0 z-10 flex gap-2 border-t border-outline-variant bg-surface-container p-2 md:sticky md:top-0 md:inset-x-auto md:bottom-auto md:min-h-screen md:w-32 md:flex-none md:flex-col md:self-start md:border-t-0 md:border-r"
    >
      {ITEMS.map((item) => (
        <Button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          aria-current={activeTab === item.id ? 'page' : undefined}
          className={`h-auto min-h-13 flex-1 flex-col gap-1 px-1 py-2 text-label whitespace-normal md:flex-none ${
            activeTab === item.id
              ? 'bg-primary-strong font-semibold text-surface-container hover:bg-primary-strong'
              : 'bg-secondary-container text-on-secondary-container hover:bg-outline-variant'
          }`}
        >
          <NavIcon name={item.id} />
          <span>{item.label}</span>
        </Button>
      ))}
    </nav>
  )
}

export default NavMenu
