import { Toaster } from 'sonner'
import { useAppliedMotion } from '@/components/motionSettings'
import { useAppliedTheme } from './themeStore'

// Keeps <html> in sync with the chosen theme and animation setting; toasts follow the theme too.
export function ThemeRoot() {
   const theme = useAppliedTheme()
   useAppliedMotion()
   return <Toaster position='top-right' richColors theme={theme} />
}
