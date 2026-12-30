import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const FIELD =
  'w-full rounded-lg border border-outline bg-surface-container px-3 text-body text-on-surface outline-none md:text-body focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-2 aria-invalid:border-error'

// Подпись, поле формы обратной связи и текст ошибки под ним.
function FeedbackField({ name, label, error, multiline, ...props }) {
  const id = `feedback-${name}`
  const fieldProps = {
    id,
    name,
    required: true,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
    ...props,
  }
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-label">{label}</Label>
      {multiline ? (
        <Textarea rows={3} className={`${FIELD} field-sizing-fixed min-h-11 resize-y py-2`} {...fieldProps} />
      ) : (
        <Input className={`${FIELD} h-11`} {...fieldProps} />
      )}
      {error && (
        <p id={`${id}-error`} className="text-label font-semibold wrap-anywhere text-error">{error}</p>
      )}
    </div>
  )
}

export default FeedbackField
