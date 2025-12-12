import { useState, useCallback } from 'react';
import type { ToastProps, ToastVariant } from '../components/ui/Toast';

type ToastInput = Omit<ToastProps, 'id' | 'onDismiss'>;

let toastId = 0;

export function useToast() {
  const [toasts, setToasts] = useState<ToastProps[]>([]);

  const addToast = useCallback((input: ToastInput) => {
    const id = `toast-${++toastId}`;
    const toast: ToastProps = {
      ...input,
      id,
      onDismiss: (dismissId) => {
        setToasts((prev) => prev.filter((t) => t.id !== dismissId));
      },
    };
    setToasts((prev) => [...prev, toast]);
    return id;
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  // Convenience methods
  const toast = useCallback(
    (message: string, options?: Partial<ToastInput>) => {
      return addToast({ message, variant: 'default', ...options });
    },
    [addToast]
  );

  const success = useCallback(
    (message: string, options?: Partial<ToastInput>) => {
      return addToast({ message, variant: 'success', ...options });
    },
    [addToast]
  );

  const error = useCallback(
    (message: string, options?: Partial<ToastInput>) => {
      return addToast({ message, variant: 'error', ...options });
    },
    [addToast]
  );

  const warning = useCallback(
    (message: string, options?: Partial<ToastInput>) => {
      return addToast({ message, variant: 'warning', ...options });
    },
    [addToast]
  );

  const info = useCallback(
    (message: string, options?: Partial<ToastInput>) => {
      return addToast({ message, variant: 'info', ...options });
    },
    [addToast]
  );

  return {
    toasts,
    addToast,
    dismissToast,
    dismissAll,
    toast,
    success,
    error,
    warning,
    info,
  };
}

export default useToast;
