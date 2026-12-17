import React, { useState } from 'react';
import { ShieldCheck, Lock, Zap, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';

export function VerifiedTrustBadge({ compact = false }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`trust-badge-card ${compact ? 'compact' : ''}`}>
      <div className="trust-badge-top">
        <div className="trust-shield-wrap">
          <ShieldCheck size={20} />
          <span className="trust-pulse" />
        </div>
        <div className="trust-copy">
          <div className="trust-title-row">
            <strong>SampattuPay Verified Checkout</strong>
            <span className="trust-verified-pill">0% MDR · Direct UPI</span>
          </div>
          <p className="trust-sub">
            256-bit TLS encrypted · HMAC-SHA256 webhook verified · Instant bank settlement
          </p>
        </div>
        {!compact && (
          <button
            type="button"
            className="trust-toggle-btn"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        )}
      </div>

      {!compact && expanded && (
        <div className="trust-details">
          <div className="trust-detail-item">
            <Lock size={15} />
            <span>Zero card storage — payments settle directly via NPCI UPI rails.</span>
          </div>
          <div className="trust-detail-item">
            <Zap size={15} />
            <span>Real-time UTR verification via SampattuPay AutoSync + HMAC-SHA256 webhooks.</span>
          </div>
          <div className="trust-detail-item">
            <CheckCircle2 size={15} />
            <span>Cryptographically signed PDF invoice generated immediately upon confirmation.</span>
          </div>
        </div>
      )}
    </div>
  );
}
