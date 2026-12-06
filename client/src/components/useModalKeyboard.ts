import { useEffect, useRef, useState } from 'react'

const focusableSelector = [
   'button:not(:disabled)',
   'input:not(:disabled)',
   'select:not(:disabled)',
   'textarea:not(:disabled)',
   '[href]',
   '[tabindex]:not([tabindex="-1"])',
].join(', ')

// Focus after a dialog closes when its opener could not take it: the opener was disabled while an async step ran (e.g. a
// roll button during an own-dice prompt) or was replaced. One frame later, the opener if it is back, else the topmost dialog.
function restoreFocusTo(opener: Element | null) {
   if (document.activeElement && document.activeElement !== document.body) return
   if (opener instanceof HTMLElement && opener.isConnected && !opener.matches(':disabled')) {
      opener.focus()
      return
   }
   const dialog = Array.from(document.querySelectorAll<HTMLElement>('[aria-modal="true"]')).at(-1)
   dialog?.querySelector<HTMLElement>(focusableSelector)?.focus()
}

export function useModalKeyboard(onClose: () => void) {
   const dialogRef = useRef<HTMLElement>(null)
   const closeRef = useRef(onClose)
   // Captured on the first render: React's autoFocus moves focus into the dialog before effects run
   const [opener] = useState(() => document.activeElement)
   const autoFocusedRef = useRef<HTMLElement | null>(null)

   useEffect(() => {
      closeRef.current = onClose
   }, [onClose])

   useEffect(() => {
      const dialog = dialogRef.current
      if (!dialog) return
      const restoreFocus = () => restoreFocusTo(opener)

      const elements = () =>
         Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector))
      // Keep the field React's autoFocus focused (it renders no attribute). Remembered, because StrictMode's
      // second effect run follows a cleanup that already returned focus to the opener.
      if (!autoFocusedRef.current && document.activeElement instanceof HTMLElement && dialog.contains(document.activeElement)) {
         autoFocusedRef.current = document.activeElement
      }
      const initiallyFocused = (autoFocusedRef.current?.isConnected ? autoFocusedRef.current : null) ??
         dialog.querySelector<HTMLElement>('[autofocus]') ?? elements()[0]
      initiallyFocused?.focus()

      function handleKeyDown(event: KeyboardEvent) {
         // Only the topmost of stacked dialogs reacts.
         if (Array.from(document.querySelectorAll('[aria-modal="true"]')).at(-1) !== dialog) return
         if (event.key === 'Escape') {
            event.preventDefault()
            closeRef.current()
            return
         }

         if (event.key !== 'Tab') return
         const focusableElements = elements()
         const first = focusableElements[0]
         const last = focusableElements.at(-1)

         if (!first || !last) return
         if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
         } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
         }
      }

      document.addEventListener('keydown', handleKeyDown)
      return () => {
         document.removeEventListener('keydown', handleKeyDown)
         if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
         if (document.activeElement !== opener) requestAnimationFrame(restoreFocus)
      }
   }, [opener])

   return dialogRef
}
