import { useEffect, useState } from 'react'
import LevelMarker from './LevelMarker.jsx'

// Маркер при смене уровня: увеличивается и меняет заливку со старого уровня на новый.
function LevelChange({ from, to, size }) {
  const [level, setLevel] = useState(from)

  // Заливка меняется на пике увеличения.
  useEffect(() => {
    const timer = setTimeout(() => setLevel(to), 200)
    return () => clearTimeout(timer)
  }, [to])

  return (
    <span className="inline-block animate-marker-pop leading-none motion-reduce:animate-none">
      <LevelMarker level={level} size={size} />
    </span>
  )
}

export default LevelChange
