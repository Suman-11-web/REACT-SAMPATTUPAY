import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Live Order Status Polling Hook
 * Polls `VITE_ORDER_STATUS_API_TEMPLATE` (e.g. `http://localhost:3000/api/orders/{orderId}/status`)
 * every 2.5 seconds while checkout is active, automatically stopping on terminal status (`PAID` / `FAILED`).
 */
export function useOrderStatusPolling({ orderId, active, onConfirmed }) {
  const template = (import.meta.env.VITE_ORDER_STATUS_API_TEMPLATE || '').trim();
  const [pollState, setPollState] = useState({
    status: 'IDLE',
    attempts: 0,
    lastCheckedAt: null,
    utr: '',
    reference: '',
    error: '',
    backendConnected: Boolean(template),
  });

  const confirmedRef = useRef(false);

  const resetPolling = useCallback(() => {
    confirmedRef.current = false;
    setPollState({
      status: 'IDLE',
      attempts: 0,
      lastCheckedAt: null,
      utr: '',
      reference: '',
      error: '',
      backendConnected: Boolean(template),
    });
  }, [template]);

  useEffect(() => {
    if (!active || !orderId) return undefined;

    confirmedRef.current = false;
    setPollState((prev) => ({
      ...prev,
      status: 'AWAITING_PAYMENT',
      error: '',
      backendConnected: Boolean(template),
    }));

    if (!template) {
      // No external backend configured — stay in SDK-callback listening mode
      return undefined;
    }

    const endpoint = template.replace('{orderId}', encodeURIComponent(orderId));
    let cancelled = false;

    const tick = async () => {
      if (cancelled || confirmedRef.current) return;
      try {
        const res = await fetch(endpoint);
        const nowLabel = new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        if (!res.ok) {
          setPollState((prev) => ({
            ...prev,
            attempts: prev.attempts + 1,
            lastCheckedAt: nowLabel,
            error: `Status API HTTP ${res.status}`,
          }));
          return;
        }
        const data = await res.json();
        const nextStatus = String(data.payment_status || data.status || 'AWAITING_PAYMENT').toUpperCase();
        setPollState((prev) => ({
          ...prev,
          status: nextStatus,
          attempts: prev.attempts + 1,
          lastCheckedAt: nowLabel,
          utr: data.utr || prev.utr,
          reference: data.payloom_reference || data.reference_code || prev.reference,
          error: '',
        }));

        if (nextStatus === 'PAID' || nextStatus === 'APPROVED' || nextStatus === 'SUCCESS') {
          confirmedRef.current = true;
          onConfirmed?.(data);
        }
      } catch (err) {
        if (!cancelled) {
          setPollState((prev) => ({
            ...prev,
            attempts: prev.attempts + 1,
            error: err?.message || 'Polling network error',
          }));
        }
      }
    };

    tick();
    const timer = setInterval(tick, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [active, orderId, template, onConfirmed]);

  return { pollState, resetPolling };
}
