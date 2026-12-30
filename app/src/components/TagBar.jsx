import { Button } from '@/components/ui/button'

// Теги-фильтры: «Все» и по одной кнопке на тег; активный отмечен.
function TagBar({ tags, activeTag, onSelect }) {
  const options = [null, ...tags]

  return (
    <div role="group" aria-label="Теги" className="flex flex-wrap gap-2">
      {options.map((tag) => {
        const isActive = tag === activeTag
        return (
          <Button
            key={tag === null ? 'reset' : `tag:${tag}`}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(tag)}
            className={`h-auto min-h-11 min-w-11 px-3 text-label ${
              isActive
                ? 'bg-primary-strong text-on-primary hover:bg-primary-strong'
                : 'bg-secondary-container text-on-secondary-container hover:bg-outline-variant'
            }`}
          >
            {tag === null ? 'Все' : tag}
          </Button>
        )
      })}
    </div>
  )
}

export default TagBar
