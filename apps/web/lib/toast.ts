import { useToastStore, type ToastVariant } from '@/store/toast.store'

interface ToastOptions {
  title?: string
  durationMs?: number
}

function show(variant: ToastVariant, message: string, options?: ToastOptions) {
  return useToastStore.getState().push({
    variant,
    message,
    title: options?.title,
    durationMs: options?.durationMs ?? (variant === 'error' ? 5000 : 3500),
  })
}

export const toast = {
  success: (message: string, options?: ToastOptions) => show('success', message, options),
  error: (message: string, options?: ToastOptions) => show('error', message, options),
  warning: (message: string, options?: ToastOptions) => show('warning', message, options),
  info: (message: string, options?: ToastOptions) => show('info', message, options),
  dismiss: (id: string) => useToastStore.getState().dismiss(id),
}
