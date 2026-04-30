// src/components/StatusBadge.jsx
// Renders a color-coded pill badge for alumni status or session status.
import React from 'react';

const ALUMNI_META = {
  not_contacted: { label: 'Not Contacted', cls: 'badge-gray' },
  contacted:     { label: 'Contacted',     cls: 'badge-blue' },
  interested:    { label: 'Interested',    cls: 'badge-yellow' },
  confirmed:     { label: 'Confirmed',     cls: 'badge-purple' },
  completed:     { label: 'Completed',     cls: 'badge-green' },
};

const SESSION_META = {
  pending:   { label: 'Pending',   cls: 'badge-yellow' },
  approved:  { label: 'Approved',  cls: 'badge-blue' },
  rejected:  { label: 'Rejected',  cls: 'badge-red' },
  completed: { label: 'Completed', cls: 'badge-green' },
};

const REMUNERATION_META = {
  pending: { label: 'Pending', cls: 'badge-yellow' },
  paid:    { label: 'Paid',    cls: 'badge-green' },
};

const MAP = {
  alumni:       ALUMNI_META,
  session:      SESSION_META,
  remuneration: REMUNERATION_META,
};

export default function StatusBadge({ status, type = 'alumni' }) {
  const meta = MAP[type] || ALUMNI_META;
  const m = meta[status] || { label: status, cls: 'badge-gray' };
  return <span className={`badge ${m.cls}`}>{m.label}</span>;
}

export { ALUMNI_META, SESSION_META, REMUNERATION_META };