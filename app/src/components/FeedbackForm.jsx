import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import FeedbackField from './FeedbackField.jsx'
import FeedbackPhoto from './FeedbackPhoto.jsx'
import { FIELD_NAMES, fieldError, hasNonLatin, maskPhoneField, photoError, photoKey } from '@/lib/feedback.js'

const EMPTY = { name: '', contact: '', phone: '', message: '' }

// Форма обратной связи: проверяет поля и благодарит; ничего не отправляет и не сохраняет.
function FeedbackForm() {
  const [values, setValues] = useState(EMPTY)
  // Тексты ошибок по именам полей.
  const [errors, setErrors] = useState({})
  const [isSent, setSent] = useState(false)
  // Выбранные фото и ошибки выбора; фото никуда не отправляются и не сохраняются.
  const [photos, setPhotos] = useState([])
  const [photoErrors, setPhotoErrors] = useState([])
  const noteRef = useRef(null)

  // «Спасибо» может оказаться ниже видимой части окна: докручиваем до него.
  useEffect(() => {
    if (isSent) noteRef.current.scrollIntoView({ block: 'nearest' })
  }, [isSent])

  // Меняет поле; уже показанную ошибку обновляет сразу, кириллицу в e-mail показывает во время набора.
  function setField(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setSent(false)
    const isWrongLayout = name === 'contact' && hasNonLatin(value.trim())
    if (!errors[name] && !isWrongLayout) return
    setErrors({ ...errors, [name]: fieldError(name, value) })
  }

  // Поле телефона: сначала маска, потом обычное изменение.
  function changePhone(e) {
    const isDeleting = String(e.nativeEvent.inputType).startsWith('delete')
    setField('phone', maskPhoneField(e.target, isDeleting))
  }

  // Добавляет подходящие фото к выбранным (без повторов), по неподходящим показывает ошибки.
  function addPhotos(files) {
    const fresh = files.filter((file) => !photoError(file) && !photos.some((photo) => photoKey(photo) === photoKey(file)))
    setPhotos([...photos, ...fresh])
    setPhotoErrors([...new Set(files.map(photoError).filter(Boolean))])
    setSent(false)
  }

  // Убирает одно фото и ошибки под кнопкой.
  function removePhoto(key) {
    setPhotos(photos.filter((photo) => photoKey(photo) !== key))
    setPhotoErrors([])
  }

  // При ошибках показывает все и ставит курсор в первую, иначе — «Спасибо» и пустые поля.
  function handleSubmit(e) {
    e.preventDefault()
    const found = {}
    FIELD_NAMES.forEach((name) => {
      found[name] = fieldError(name, values[name])
    })
    const firstInvalid = FIELD_NAMES.find((name) => found[name])
    if (firstInvalid) {
      setErrors(found)
      setSent(false)
      e.currentTarget.elements[firstInvalid].focus()
      return
    }
    setValues(EMPTY)
    setErrors({})
    setPhotos([])
    setPhotoErrors([])
    setSent(true)
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      autoComplete="off"
      className="flex min-h-0 flex-col gap-2 overflow-y-auto px-3 pt-1 pb-3"
    >
      <FeedbackField
        name="name"
        label="Имя"
        error={errors.name}
        value={values.name}
        onChange={(e) => setField('name', e.target.value)}
        maxLength={100}
        placeholder="Имя Фамилия"
      />
      <FeedbackField
        name="contact"
        label="E-mail"
        error={errors.contact}
        value={values.contact}
        onChange={(e) => setField('contact', e.target.value)}
        type="email"
        maxLength={100}
      />
      <FeedbackField
        name="phone"
        label="Номер телефона"
        error={errors.phone}
        value={values.phone}
        onChange={changePhone}
        type="tel"
        maxLength={20}
        autoComplete="tel"
      />
      <FeedbackField
        name="message"
        label="Сообщение"
        error={errors.message}
        value={values.message}
        onChange={(e) => setField('message', e.target.value)}
        maxLength={1000}
        multiline
      />
      <FeedbackPhoto photos={photos} errors={photoErrors} onPick={addPhotos} onRemove={removePhoto} />
      <Button
        type="submit"
        className="h-auto min-h-11 shrink-0 bg-primary-strong text-label text-surface-container hover:bg-primary-strong/90"
      >
        Отправить
      </Button>
      {isSent && (
        <p
          ref={noteRef}
          role="status"
          className="rounded-sm border-2 border-primary bg-primary-container px-4 py-2 text-body font-semibold text-on-surface"
        >
          Спасибо, сообщение получено
        </p>
      )}
    </form>
  )
}

export default FeedbackForm
