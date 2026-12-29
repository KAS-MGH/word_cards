import { createCn } from 'cn/config'

// Склейка классов: называем свои размеры шрифта из @theme, иначе text-label и другие принимаются за цвет.
export const cn = createCn({
  extend: { theme: { text: ['headline', 'title', 'body', 'label', 'label-sm'] } },
})
