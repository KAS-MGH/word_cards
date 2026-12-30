// Проверки и маска формы «Обратная связь» — те же правила, что в старой странице (specs/013).

// Проверяет имя: возвращает текст ошибки или пустую строку, если имя правильное.
function validateName(value) {
  if (value === '') return 'Введите имя'
  if (value.length > 100) return `Не больше 100 символов, сейчас ${value.length}`
  if (!/^[\p{L} -]+$/u.test(value)) return 'Только буквы, пробел, дефис'
  if (!/^\p{L}+([ -]\p{L}+)*$/u.test(value)) return 'Пробел и дефис — только между буквами'
  if (value.replace(/[ -]/g, '').length < 2) return 'Имя — минимум 2 буквы'
  return ''
}

// Говорит, есть ли в тексте кириллица или другие нелатинские знаки.
export function hasNonLatin(text) {
  return /[^\x00-\x7F]/.test(text)
}

// Проверяет e-mail: возвращает текст ошибки или пустую строку, если адрес правильный.
function validateEmail(value) {
  const checkText = 'Проверьте e-mail, пример: anna@mail.ru'
  if (value === '') return 'Введите e-mail'
  if (hasNonLatin(value)) return 'E-mail — только латиницей, например anna@mail.ru'
  if (!value.includes('@')) return 'В e-mail нужен знак @'
  const parts = value.split('@')
  if (parts.length !== 2) return checkText
  const [localPart, domain] = parts
  if (!domain.includes('.')) return 'После @ нужен домен, например mail.ru'
  if (localPart.length > 64) return 'До @ — не больше 64 символов'
  if (value.length > 100) return checkText
  if (!/^[A-Za-z0-9_+-]+(\.[A-Za-z0-9_+-]+)*$/.test(localPart)) return checkText
  if (!/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(domain)) return checkText
  return ''
}

// Проверяет номер телефона: возвращает текст ошибки или пустую строку, если номер правильный.
function validatePhone(value) {
  const digits = value.replace(/\D/g, '')
  if (digits === '') return 'Введите номер телефона'
  if (digits[0] === '7') {
    if (digits.length !== 11) return 'Номер неполный: нужно 10 цифр после +7'
  } else if (digits.length < 8 || digits.length > 15) {
    return 'Номер с кодом страны: от 8 до 15 цифр'
  }
  return ''
}

// Проверяет сообщение: возвращает текст ошибки или пустую строку, если длина от 10 до 300 символов.
function validateMessage(value) {
  if (value === '') return 'Напишите сообщение'
  if (value.length < 10) return `Минимум 10 символов, сейчас ${value.length}`
  if (value.length > 300) return `Не больше 300 символов, сейчас ${value.length}`
  return ''
}

// Правила по именам полей, по порядку полей на экране.
const RULES = {
  name: validateName,
  contact: validateEmail,
  phone: validatePhone,
  message: validateMessage,
}

export const FIELD_NAMES = Object.keys(RULES)

// Возвращает текст ошибки поля (пустая строка — ошибки нет).
export function fieldError(name, value) {
  return RULES[name](value.trim())
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024

// Проверяет файл: возвращает текст ошибки или пустую строку, если это фото jpg или png до 5 МБ.
export function photoError(file) {
  const isPhotoName = /\.(jpe?g|png)$/i.test(file.name)
  const isPhotoType = file.type === '' || file.type === 'image/jpeg' || file.type === 'image/png'
  if (!isPhotoName || !isPhotoType) return 'Только фото jpg или png'
  if (file.size > MAX_PHOTO_BYTES) return 'Фото не больше 5 МБ'
  return ''
}

// Признак фото, по которому отличаем один выбранный файл от другого.
export function photoKey(file) {
  return `${file.name}|${file.size}|${file.lastModified}`
}

// Раскладывает цифры после +7 по шаблону +7 (XXX) XXX XX XX.
function formatKazakhPhone(rest) {
  let text = '+7'
  if (rest.length > 0) text += ` (${rest.slice(0, 3)}`
  if (rest.length > 3) text += `) ${rest.slice(3, 6)}`
  if (rest.length > 6) text += ` ${rest.slice(6, 8)}`
  if (rest.length > 8) text += ` ${rest.slice(8, 10)}`
  return text
}

// Раскладывает цифры международного номера: + и группы 2, 2, 4, 4, 3 через пробел.
function formatInternationalPhone(digits) {
  const groups = []
  let start = 0
  for (const size of [2, 2, 4, 4, 3]) {
    if (start < digits.length) groups.push(digits.slice(start, start + size))
    start += size
  }
  return `+${groups.join(' ')}`
}

// Дописывает 7 к номеру, набранному без 8 и +7: начало 70 или 747 — это уже код оператора.
function addCountryCode(digits) {
  return /^(70|747)/.test(digits) ? `7${digits}` : digits
}

// Превращает введённый текст в номер по маске: 7 или 8 в начале — +7 (XXX) XXX XX XX, иначе + и до 15 цифр.
export function formatPhone(raw, isDeleting) {
  const hasPlus = raw.trim().startsWith('+')
  const typed = raw.replace(/\D/g, '')
  const digits = isDeleting ? typed : addCountryCode(typed)
  if (digits === '') return hasPlus ? '+' : ''
  const isKazakh = digits[0] === '7' || (digits[0] === '8' && !hasPlus)
  if (isKazakh) return formatKazakhPhone(digits.slice(1, 11))
  return formatInternationalPhone(digits.slice(0, 15))
}

// Находит место в тексте сразу после заданного числа цифр (для курсора после маски).
function positionAfterDigits(text, digitCount) {
  if (digitCount === 0) return text.startsWith('+') ? 1 : 0
  let seen = 0
  for (let i = 0; i < text.length; i++) {
    if (/\d/.test(text[i])) seen++
    if (seen === digitCount) return i + 1
  }
  return text.length
}

// Применяет маску прямо в поле и оставляет курсор после той же цифры; возвращает новый текст.
export function maskPhoneField(field, isDeleting) {
  const raw = field.value
  const caret = field.selectionStart ?? raw.length
  const digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, '').length
  const masked = formatPhone(raw, isDeleting)
  if (masked === raw) return masked
  const addedDigits = Math.max(0, masked.replace(/\D/g, '').length - raw.replace(/\D/g, '').length)
  field.value = masked
  if (document.activeElement === field) {
    const position = positionAfterDigits(masked, digitsBeforeCaret + addedDigits)
    field.setSelectionRange(position, position)
  }
  return masked
}
