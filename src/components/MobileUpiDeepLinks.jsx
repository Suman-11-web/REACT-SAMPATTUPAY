import React, { useMemo, useState } from 'react';
import { Smartphone, Copy, Check, ExternalLink } from 'lucide-react';
import { buildMobileUpiLinks, formatInr } from '../lib/upi';

export function MobileUpiDeepLinks({ amount, orderId }) {
  const upiId = import.meta.env.VITE_MERCHANT_UPI_ID || 'merchant@upi';
  const merchantName = import.meta.env.VITE_MERCHANT_NAME || 'SampattuPay Studio';
  const [copiedKey, setCopiedKey] = useState('');

  const { genericUpi, apps } = useMemo(
    () =>
      buildMobileUpiLinks({
        upiId,
        merchantName,
        amount,
        orderId,
      }),
    [upiId, merchantName, amount, orderId]
  );

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="upi-links-card">
      <div className="upi-links-head">
        <div className="upi-links-title">
          <Smartphone size={17} />
          <strong>Mobile 1-Tap UPI Deep Links</strong>
        </div>
        <span className="upi-amt-pill">{formatInr(amount)}</span>
      </div>
      <p className="muted small" style={{ marginTop: 4, marginBottom: 12 }}>
        On mobile, tap your preferred UPI app to launch with exact amount &amp; Order Ref pre-filled.
      </p>

      <div className="upi-app-grid">
        {apps.map((app) => (
          <a key={app.id} href={app.href} className="upi-app-btn">
            <span className="upi-app-dot" style={{ background: app.color }} />
            <span className="upi-app-name">{app.name}</span>
            <ExternalLink size={13} className="muted" />
          </a>
        ))}
      </div>

      <div className="upi-copy-bar">
        <div className="upi-copy-meta">
          <span className="muted small">Merchant VPA</span>
          <code>{upiId}</code>
        </div>
        <div className="upi-copy-actions">
          <button
            type="button"
            className="btn btn-outline btn-xs"
            onClick={() => handleCopy('vpa', upiId)}
          >
            {copiedKey === 'vpa' ? <Check size={13} /> : <Copy size={13} />}
            {copiedKey === 'vpa' ? 'Copied' : 'Copy UPI'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-xs"
            onClick={() => handleCopy('uri', genericUpi)}
          >
            {copiedKey === 'uri' ? <Check size={13} /> : <Copy size={13} />}
            {copiedKey === 'uri' ? 'URI Copied' : 'Copy upi://'}
          </button>
        </div>
      </div>
    </div>
  );
}
