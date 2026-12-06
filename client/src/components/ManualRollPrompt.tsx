import { Check, Dices } from 'lucide-react'
import { useId, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useLanguageStore } from '../locales/languageStore'
import { t } from '../locales/translation'
import { answerManualRoll, parseDieValue, useManualRolls, type ManualRoll } from './manualRolls'
import { useModalKeyboard } from './useModalKeyboard'

// Own dice (Settings → Dice): asks for the results of the player's physical dice, one roll at a time.
export function ManualRollPrompt() {
   const roll = useManualRolls((state) => state.queue[0])
   const queued = useManualRolls((state) => state.queue.length)
   const answered = useManualRolls((state) => state.answered)
   if (!roll) return null
   // Portal at the end of <body>: above dialogs that are open (and portalled) when the roll starts
   return createPortal(<ManualRollDialog roll={roll} position={answered + 1} total={answered + queued} />, document.body)
}

// Stays mounted while rolls are queued, so focus returns to the control that started the first one
function ManualRollDialog({ roll, position, total }: { roll: ManualRoll; position: number; total: number }) {
   const titleId = useId()
   const hintId = useId()
   // Escape lets the app roll (user decision, Dec 2026: no cancel, the roll always ends with numbers)
   const dialogRef = useModalKeyboard(() => answerManualRoll(roll.id, null))
   return <div className='modal-backdrop manual-roll-backdrop' role='presentation'>
      <section ref={dialogRef} className='modal-card manual-roll-dialog' role='dialog' aria-modal='true' aria-labelledby={titleId} aria-describedby={hintId}>
         <ManualRollForm key={roll.id} roll={roll} position={position} total={total} titleId={titleId} hintId={hintId} />
      </section>
   </div>
}

function ManualRollForm({ roll, position, total, titleId, hintId }: {
   roll: ManualRoll; position: number; total: number; titleId: string; hintId: string
}) {
   const language = useLanguageStore((state) => state.language)
   const errorId = useId()
   const formRef = useRef<HTMLFormElement>(null)
   const [values, setValues] = useState(() => roll.colors.map(() => ''))
   const [showErrors, setShowErrors] = useState(false)
   const die = `${language === 'de' ? 'W' : 'd'}${roll.sides}`
   const count = roll.colors.length
   const dice = count > 1 ? `${count} × ${die}` : die
   const parsed = values.map((value) => parseDieValue(value, roll.sides))
   const invalid = parsed.map((value) => value === null)

   function submit(event: FormEvent<HTMLFormElement>) {
      event.preventDefault()
      if (parsed.every((value): value is number => value !== null)) {
         answerManualRoll(roll.id, parsed)
         return
      }
      setShowErrors(true)
      formRef.current?.querySelectorAll<HTMLInputElement>('.manual-roll-die input')[invalid.indexOf(true)]?.focus()
   }

   return <>
      <header className='manual-roll-header'>
         <p className='eyebrow'>
            {t('Own dice', language)}
            {total > 1 && ` · ${t('{position} of {total}', language).replace('{position}', String(position)).replace('{total}', String(total))}`}
         </p>
         <h2 id={titleId}>{roll.label?.title ?? t('Roll {dice}', language).replace('{dice}', dice)}</h2>
         {roll.label?.confirmation && <span className='manual-roll-confirmation'>{t('Confirmation roll', language)}</span>}
         {roll.label?.detail && <p className='manual-roll-detail'>{roll.label.detail}</p>}
      </header>
      <p id={hintId} className='manual-roll-hint'>{t('Roll {dice} and enter what you rolled.', language).replace('{dice}', dice)}</p>
      <form ref={formRef} className='manual-roll-form' onSubmit={submit} noValidate>
         <div className='manual-roll-dice'>
            {roll.colors.map((color, index) => {
               const name = roll.label?.dice?.[index] ?? (count > 1 ? `${die} ${index + 1}` : die)
               const wrong = showErrors && invalid[index]
               return <label key={index} className='manual-roll-die' style={{ '--die-color': color } as CSSProperties}>
                  <span className='manual-roll-die-name'><i aria-hidden='true' />{name}</span>
                  <input type='text' inputMode='numeric' autoComplete='off' maxLength={3} value={values[index]}
                     autoFocus={index === 0} aria-invalid={wrong} aria-describedby={wrong ? errorId : undefined}
                     onChange={(event) => setValues((current) => current.map((value, slot) => slot === index ? event.target.value : value))} />
               </label>
            })}
         </div>
         {showErrors && invalid.some(Boolean) && <p id={errorId} className='field-error' role='alert'>
            {t('Enter a number from 1 to {sides}.', language).replace('{sides}', String(roll.sides))}</p>}
         <footer className='modal-actions'>
            <button className='quiet-button' type='button' onClick={() => answerManualRoll(roll.id, null)}>
               <Dices size={16} /> {t('Let the app roll', language)}
            </button>
            <button className='primary-button' type='submit'><Check size={16} /> {t('Confirm', language)}</button>
         </footer>
      </form>
   </>
}
