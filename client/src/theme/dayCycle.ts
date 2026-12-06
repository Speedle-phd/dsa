import { useMotionSettings } from '@/components/motionSettings'

// Day-night cycle (user request, Dec 2026): when the in-game date moves, night falls over the app and lifts again.
// One full-page layer in the current theme's own ink colour fades in and out: it darkens light themes (multiply) and
// brightens dark ones (screen), so the theme's hues stay and only one opacity animates (smooth on the compositor).
// Each half ends on the layer's transitionend; a timer covers a transition that never fires. With animations off
// (Settings) it is skipped. The cycle is itself the progress feedback, so callers lock their controls until it resolves.
const halfMs = 420
let running: Promise<void> | null = null

export function playDayCycle(onNight?: () => void): Promise<void> {
   if (running) return running
   if (!useMotionSettings.getState().animations) return Promise.resolve()
   running = cycle(onNight).finally(() => { running = null })
   return running
}

function settled(layer: HTMLElement) {
   return new Promise<void>((resolve) => {
      const done = () => { window.clearTimeout(timer); layer.removeEventListener('transitionend', onEnd); resolve() }
      const onEnd = (event: TransitionEvent) => { if (event.target === layer && event.propertyName === 'opacity') done() }
      const timer = window.setTimeout(done, halfMs + 400)
      layer.addEventListener('transitionend', onEnd)
   })
}

async function cycle(onNight?: () => void) {
   const layer = document.createElement('div')
   layer.className = 'day-cycle-layer'
   layer.setAttribute('aria-hidden', 'true')
   document.body.append(layer)
   try {
      layer.getBoundingClientRect() // start from opacity 0 before the change
      layer.classList.add('is-night')
      await settled(layer)
      onNight?.()
      layer.classList.remove('is-night')
      await settled(layer)
   } finally {
      layer.remove()
   }
}
