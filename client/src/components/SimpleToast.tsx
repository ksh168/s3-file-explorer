import { useState, useEffect, createContext, useContext } from 'react';

// Types for our toast system
type ToastType = 'success' | 'error' | 'info';

interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
  title?: string;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, title?: string) => void;
}

// Create a context for the toast
const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Custom hook to use the toast
export function useSimpleToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useSimpleToast must be used within a SimpleToastProvider');
  }
  return context;
}

// Toast provider component
export function SimpleToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Function to add a toast
  const showToast = (message: string, type: ToastType = 'info', title?: string) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type, title }]);
    
    // Automatically remove toast after 5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 5000);
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column-reverse',
        gap: '10px'
      }}>
        {toasts.map(toast => (
          <div 
            key={toast.id}
            style={{
              backgroundColor: toast.type === 'error' ? '#FEE2E2' : 
                              toast.type === 'success' ? '#D1FAE5' : '#E0F2FE',
              border: `1px solid ${toast.type === 'error' ? '#F87171' : 
                              toast.type === 'success' ? '#34D399' : '#60A5FA'}`,
              padding: '12px 16px',
              borderRadius: '4px',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
              minWidth: '300px',
              color: '#1F2937'
            }}
          >
            {toast.title && <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{toast.title}</div>}
            <div>{toast.message}</div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
} 