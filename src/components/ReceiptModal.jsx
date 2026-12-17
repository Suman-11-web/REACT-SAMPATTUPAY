import React from 'react';
import { CheckCircle2, Printer, ExternalLink, ArrowLeft } from 'lucide-react';
import { formatInr } from '../lib/upi';

export function ReceiptModal({ order, onClose }) {
  if (!order) return null;

  return (
    <div className="receipt-shell">
      <div className="card receipt-card">
        <div className="receipt-top">
          <div>
            <span className="eyebrow-pill success">
              <CheckCircle2 size={14} /> Payment Verified
            </span>
            <h2>Order {order.orderId}</h2>
            <p className="muted small">
              {order.customerName} · {order.customerEmail} · {order.createdAt}
            </p>
          </div>
          <span className="status-pill success">{order.paymentStatus}</span>
        </div>

        <div className="receipt-meta-grid">
          <div>
            <span className="muted small">SampattuPay Reference</span>
            <strong><code>{order.referenceCode || 'PLM-VERIFIED'}</code></strong>
          </div>
          <div>
            <span className="muted small">Bank UTR</span>
            <strong><code>{order.utr || 'Captured via AutoSync'}</code></strong>
          </div>
          <div>
            <span className="muted small">Verified Sender</span>
            <strong>{order.payerName || order.customerName}</strong>
          </div>
          <div>
            <span className="muted small">UPI App</span>
            <strong>{order.upiApp || 'UPI'}</strong>
          </div>
        </div>

        <table className="receipt-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.quantity}</td>
                <td>{formatInr(item.price * item.quantity)}</td>
              </tr>
            ))}
            {(order.bumps || []).map((bump) => (
              <tr key={bump.id}>
                <td>+ {bump.title} <span className="muted small">(Order Bump)</span></td>
                <td>1</td>
                <td>{formatInr(bump.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="receipt-totals">
          <div><span>Subtotal</span><span>{formatInr(order.totals.subtotal)}</span></div>
          {order.totals.discount > 0 && (
            <div><span>Discount ({order.promoCode})</span><span>−{formatInr(order.totals.discount)}</span></div>
          )}
          <div>
            <span>Shipping</span>
            <span>{order.totals.shipping === 0 ? 'FREE' : formatInr(order.totals.shipping)}</span>
          </div>
          <div className="grand">
            <span>Total Paid</span>
            <strong>{formatInr(order.totals.total)}</strong>
          </div>
        </div>

        <div className="receipt-actions no-print">
          <button type="button" className="btn btn-outline" onClick={() => window.print()}>
            <Printer size={15} /> Print Invoice
          </button>
          {order.receiptUrl && (
            <a
              href={order.receiptUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <ExternalLink size={15} /> Official PDF Receipt
            </a>
          )}
          <button type="button" className="btn btn-outline" onClick={onClose}>
            <ArrowLeft size={15} /> Back to Store
          </button>
        </div>
      </div>
    </div>
  );
}
