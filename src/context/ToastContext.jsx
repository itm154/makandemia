import { createContext } from "preact";
import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "preact/hooks";

import { Toast } from "../components/Toast";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismissToast = useCallback(() => {
    clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message, { variant = "success", duration = 2000 } = {}) => {
      clearTimeout(timerRef.current);
      setToast({ message, variant });

      if (duration > 0) {
        timerRef.current = setTimeout(() => {
          setToast(null);
        }, duration);
      }
    },
    [],
  );

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <Toast message={toast?.message} variant={toast?.variant} />
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
