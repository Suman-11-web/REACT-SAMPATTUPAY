import React from 'react';
import { Sparkles, Check } from 'lucide-react';
import { formatInr } from '../lib/upi';

export function OrderBumpCard({ bumps, selectedIds, onToggle }) {
  return (
    <div className="bump-section">
      <div className="bump-header">
        <Sparkles size={16} />
        <span>One-Click Checkout Add-Ons (Order Bump)</span>
      </div>
      <div className="bump-list">
        {bumps.map((bump) => {
          const checked = selectedIds.includes(bump.id);
          const savePct = Math.round(((bump.originalPrice - bump.price) / bump.originalPrice) * 100);
          return (
            <button
              key={bump.id}
              type="button"
              className={`bump-item ${checked ? 'selected' : ''}`}
              onClick={() => onToggle(bump.id)}
              aria-pressed={checked}
            >
              <span className={`bump-checkbox ${checked ? 'checked' : ''}`}>
                {checked && <Check size={13} strokeWidth={3} />}
              </span>
              <span className="bump-content">
                <span className="bump-title-row">
                  <strong>{bump.title}</strong>
                  <span className="bump-tag">{bump.badge}</span>
                </span>
                <span className="bump-sub">{bump.subtitle}</span>
              </span>
              <span className="bump-price-col">
                <strong>+{formatInr(bump.price)}</strong>
                <span className="bump-mrp">{formatInr(bump.originalPrice)}</span>
                <span className="bump-save">Save {savePct}%</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
