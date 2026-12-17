import React from 'react';
import { Radio, CheckCircle2, AlertCircle } from 'lucide-react';

const STAGES = [
  { key: 'INITIATED', label: 'Order Created' },
  { key: 'AWAITING_PAYMENT', label: 'UPI QR Live' },
  { key: 'VERIFYING', label: 'UTR Checking' },
  { key: 'PAID', label: 'Confirmed' },
];

function stageIndex(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'PAID' || s === 'APPROVED' || s === 'SUCCESS') return 3;
  if (s === 'UNDER_REVIEW' || s === 'VERIFYING') return 2;
  if (s === 'AWAITING_PAYMENT' || s === 'PENDING') return 1;
  return 0;
}

export function LiveStatusPoller({ orderId, active, pollState }) {
  if (!orderId) return null;
  const currentIdx = stageIndex(pollState.status);
  const isPaid = currentIdx === 3;

  return (
    <div className={`poller-card ${isPaid ? 'paid' : ''}`}>
      <div className="poller-head">
        <div className="poller-title">
          {isPaid ? (
            <CheckCircle2 size={17} className="text-success" />
          ) : (
            <Radio size={17} className={active ? 'spin-pulse text-primary' : 'muted'} />
          )}
          <strong>Live Payment Status Polling</strong>
        </div>
        <span className={`status-pill ${isPaid ? 'success' : active ? 'live' : 'muted'}`}>
          {isPaid
            ? 'CONFIRMED'
            : active
            ? pollState.backendConnected
              ? `Polling (${pollState.attempts})`
              : 'Listening to SDK'
            : 'Idle'}
        </span>
      </div>

      <div className="poller-steps">
        {STAGES.map((st, idx) => (
          <div key={st.key} className={`poller-step ${idx <= currentIdx ? 'done' : ''}`}>
            <span className="poller-dot" />
            <span>{st.label}</span>
          </div>
        ))}
      </div>

      <div className="poller-foot muted small">
        <span>Order: <code>{orderId}</code></span>
        {pollState.lastCheckedAt && <span>Last check: {pollState.lastCheckedAt}</span>}
        {pollState.utr && <span>UTR: <code>{pollState.utr}</code></span>}
      </div>

      {pollState.error && (
        <div className="poller-err small">
          <AlertCircle size={14} /> {pollState.error}
        </div>
      )}
    </div>
  );
}
