import { useCallback, useEffect, useState } from 'react';

const DEFAULT_SDK_URL = 'https://payloom.pythonanywhere.com/payment.js';

/**
 * React 18 hook that dynamically loads SampattuPay's `payment.js` drop-in SDK
 * and exposes `openCheckout(...)` with clean error handling and sandbox support.
 */
export function useSampattuPay() {
  const apiKey =
    import.meta.env.VITE_SAMPATTUPAY_API_KEY || 'pk_test_replace_with_your_gateway_key';
  const sdkUrl = import.meta.env.VITE_SAMPATTUPAY_SDK_URL || DEFAULT_SDK_URL;
  const isPlaceholderKey = apiKey.includes('replace_with_your');

  const [sdkStatus, setSdkStatus] = useState(() =>
    typeof window !== 'undefined' && typeof window.PaymentGateway !== 'undefined'
      ? 'ready'
      : 'loading'
  );
  const [sdkError, setSdkError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (typeof window.PaymentGateway !== 'undefined') {
      setSdkStatus('ready');
      return undefined;
    }

    let script = document.querySelector(`script[data-sampattupay-sdk="${sdkUrl}"]`);
    const onLoad = () => {
      if (typeof window.PaymentGateway !== 'undefined') {
        setSdkStatus('ready');
        setSdkError('');
      } else {
        setSdkStatus('error');
        setSdkError('payment.js loaded but PaymentGateway global was not found.');
      }
    };
    const onError = () => {
      setSdkStatus('error');
      setSdkError('Could not load payment.js SDK. Check VITE_SAMPATTUPAY_SDK_URL or network.');
    };

    if (!script) {
      script = document.createElement('script');
      script.src = sdkUrl;
      script.async = true;
      script.dataset.sampattupaySdk = sdkUrl;
      document.body.appendChild(script);
    }

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);

    return () => {
      script?.removeEventListener('load', onLoad);
      script?.removeEventListener('error', onError);
    };
  }, [sdkUrl]);

  const openCheckout = useCallback(
    ({ amount, title, orderId, customerName, onPaid, onStay, onCancel }) => {
      if (typeof window === 'undefined' || typeof window.PaymentGateway === 'undefined') {
        throw new Error(
          sdkError || 'SampattuPay payment.js SDK is still loading. Please try again in a moment.'
        );
      }

      window.PaymentGateway.pay({
        apiKey,
        amount: Number(amount),
        title,
        orderId,
        customerName: customerName || undefined,
        onPaid: (data) => onPaid?.(data || {}),
        onStay: () => onStay?.(),
        onCancel: (info) => onCancel?.(info || {}),
      });
    },
    [apiKey, sdkError]
  );

  return {
    apiKey,
    sdkUrl,
    sdkStatus,
    sdkError,
    isPlaceholderKey,
    openCheckout,
  };
}
