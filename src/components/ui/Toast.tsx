import { create } from 'zustand';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  kind: ToastKind;
}

interface ToastState {
  toasts: ToastItem[];
  push: (title: string, kind?: ToastKind, description?: string) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (title, kind = 'info', description) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, title, kind, description }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = {
  success: (title: string, description?: string) => useToastStore.getState().push(title, 'success', description),
  error: (title: string, description?: string) => useToastStore.getState().push(title, 'error', description),
  warning: (title: string, description?: string) => useToastStore.getState().push(title, 'warning', description),
  info: (title: string, description?: string) => useToastStore.getState().push(title, 'info', description),
};

const icons = {
  success: <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />,
  error: <XCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />,
  warning: <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />,
  info: <Info className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5" />,
};

export function ToastViewport() {
  const { toasts, dismiss } = useToastStore();

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            className="pointer-events-auto flex items-start gap-3 rounded-xl glass-panel border border-white/12 p-3.5 shadow-xl"
          >
            {icons[item.kind]}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white">{item.title}</p>
              {item.description && <p className="mt-0.5 text-xs text-slate-400">{item.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
