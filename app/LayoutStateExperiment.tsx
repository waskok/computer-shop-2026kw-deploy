'use client';

import { useState } from 'react';

export default function LayoutStateExperiment() {
  const [ dismissed, setDismissed ] = useState(false);

  if (dismissed) {
    return null;
  }

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.35rem 0.85rem',
        backgroundColor: 'rgba(24, 24, 23, 0.25)',
        borderRadius: '4px',
        fontSize: '0.85rem',
        marginBottom: '0.5rem',
      }}
    >
      <span>Rozszerzenie 3 eksperyment</span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        style={{
          padding: '0.15rem 0.5rem',
          backgroundColor: '#bcbcb7',
          color: '#181817',
          border: 'none',
          borderRadius: '4px',
          fontWeight: 'bold',
          cursor: 'pointer',
        }}
      >
        Ukryj
      </button>
    </div>
  );
}