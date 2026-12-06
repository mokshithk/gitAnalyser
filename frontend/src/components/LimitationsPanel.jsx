import React, { useState } from 'react';

const LIMITATIONS = [
  {
    title: "Thin or Squashed Git History",
    desc: "Repositories with few commits or squashed feature branches lack temporal resolution, obscuring incremental development."
  },
  {
    title: "No Git Metadata in Zip Uploads",
    desc: "Zip submissions without a .git folder run in similarity-only mode with zero commit telemetry or pacing data."
  },
  {
    title: "Reference Corpus Boundedness",
    desc: "Similarity scans compare against indexed reference repositories and peer projects in this system's database."
  },
  {
    title: "Timestamp Forgeability",
    desc: "Git timestamps can be manually overridden via environment variables (GIT_COMMITTER_DATE) or interactive rebase."
  },
  {
    title: "Language Support Scope",
    desc: "Structural AST fingerprinting normalizes Python syntax. Multi-language AST normalization is planned for future releases."
  }
];

export default function LimitationsPanel() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="card" style={{ marginTop: '1.5rem', padding: '1rem 1.25rem' }}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          userSelect: 'none',
          gap: '0.75rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <svg style={{ width: '18px', height: '18px', color: 'var(--text-secondary)', flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
            System Limitations & Boundary Conditions ({LIMITATIONS.length})
          </span>
        </div>
        <span style={{ fontSize: '0.78rem', color: 'var(--accent-blue)', fontFamily: 'var(--font-mono)' }}>
          {isOpen ? 'Hide' : 'Expand'}
        </span>
      </div>

      {isOpen && (
        <div style={{
          marginTop: '1rem',
          borderTop: '1px solid var(--border-color)',
          paddingTop: '1rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '0.85rem'
        }}>
          {LIMITATIONS.map((lim, idx) => (
            <div key={idx} style={{
              background: 'var(--bg-inset)',
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--accent-blue)', marginBottom: '0.25rem' }}>
                {lim.title}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {lim.desc}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
