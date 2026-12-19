import { useState, useRef, useEffect, useCallback } from 'react';

/**
 * Manages transient toast messages with safe timer replacement and unmount cleanup.
 */
export function useToast(durationMs = 3000) {
  const [toastMsg, setToastMsg] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const showToast = useCallback(
    (msg) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToastMsg(msg);
      timerRef.current = setTimeout(() => {
        setToastMsg('');
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  return [toastMsg, showToast];
}
