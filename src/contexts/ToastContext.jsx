import React, { createContext, useState, useContext, useCallback } from 'react';

const ToastContext = createContext();

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      removeToast(id);
    }, 3000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`
              pointer-events-auto
              min-w-[200px] max-w-sm
              px-4 py-3 rounded-lg shadow-2xl
              text-sm font-medium text-white
              flex items-center gap-3
              animate-fade-in-up
              backdrop-blur-md border border-white/10
              ${toast.type === 'error' ? 'bg-red-500/90' : 
                toast.type === 'success' ? 'bg-green-500/90' : 
                'bg-zinc-800/90'}
            `}
          >
            <span>
              {toast.type === 'error' ? '🚨' : 
               toast.type === 'success' ? '✅' : 'ℹ️'}
            </span>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
