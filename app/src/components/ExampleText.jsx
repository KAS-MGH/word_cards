import { splitExample } from '@/lib/words.js'

// Пример употребления: слово выделено жирным, если оно есть в тексте.
function ExampleText({ example, word }) {
  const [before, found, after] = splitExample(example, word)

  return (
    <p className="border-l-4 border-primary pl-2 text-label text-on-surface-variant wrap-anywhere">
      {before}
      {found && <b className="text-on-surface">{found}</b>}
      {after}
    </p>
  )
}

export default ExampleText
