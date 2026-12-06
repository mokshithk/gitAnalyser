import React, { useState } from 'react';

export default function MatchViewer({ matches }) {
  const [selectedMatchIndex, setSelectedMatchIndex] = useState(0);
  const [pairSearch, setPairSearch] = useState('');
  const [exactOnly, setExactOnly] = useState(false);

  if (!matches || matches.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
        No similarity matches found above the similarity threshold.
      </div>
    );
  }

  const activeMatch = matches[selectedMatchIndex] || matches[0];
  const matchedPairs = activeMatch.details?.matched_pairs || [];

  const filteredPairs = matchedPairs
    .filter((pair) => {
      if (exactOnly && pair.match_type !== 'exact_ast') return false;
      if (!pairSearch.trim()) return true;
      const q = pairSearch.trim().toLowerCase();
      return (
        (pair.source_function || '').toLowerCase().includes(q) ||
        (pair.target_function || '').toLowerCase().includes(q) ||
        (pair.source_file || '').toLowerCase().includes(q) ||
        (pair.target_file || '').toLowerCase().includes(q)
      );
    })
    .slice()
    .sort((a, b) => (b.similarity_score || 1) - (a.similarity_score || 1));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Target Selector Tabs */}
      <div className="tab-bar">
        {matches.map((m, idx) => {
          const isSelected = idx === selectedMatchIndex;
          const scorePercent = Math.round(m.score * 100);
          const cleanLabel = m.target_ref.replace(/\/+$/, '').split('/').pop() || m.target_ref;
          return (
            <button
              key={m.id || idx}
              onClick={() => { setSelectedMatchIndex(idx); setPairSearch(''); setExactOnly(false); }}
              className={`tab-btn ${isSelected ? 'active' : ''}`}
            >
              <span>{cleanLabel}</span>
              <span className={`badge ${scorePercent >= 85 ? 'badge-high' : 'badge-medium'}`} style={{ fontSize: '0.65rem', padding: '0.12rem 0.45rem' }}>
                {scorePercent}%
              </span>
            </button>
          );
        })}
      </div>

      {/* Target Overview & Pair Filter Controls */}
      <div className="card-elevated" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Comparing against: </span>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-blue)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>
            {activeMatch.target_ref}
          </span>
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
            ({activeMatch.target_type})
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={pairSearch}
            onChange={(e) => setPairSearch(e.target.value)}
            placeholder="Filter by function or file..."
            className="form-input"
            style={{ width: '210px', padding: '0.35rem 0.65rem', fontSize: '0.76rem' }}
          />
          <button
            onClick={() => setExactOnly(!exactOnly)}
            className="btn btn-secondary"
            style={{
              padding: '0.35rem 0.7rem',
              fontSize: '0.75rem',
              background: exactOnly ? 'var(--bg-hover)' : 'transparent',
              borderColor: exactOnly ? 'var(--sev-high)' : 'var(--border-color)',
              color: exactOnly ? '#fca5a5' : 'var(--text-secondary)',
            }}
          >
            Exact AST Only
          </button>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            <strong>{filteredPairs.length}</strong> / {matchedPairs.length} pair(s)
          </span>
        </div>
      </div>

      {/* Matched Pairs Side-by-Side Diff */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {filteredPairs.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '1.75rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            No matched function pairs match this filter.
          </div>
        ) : filteredPairs.map((pair, pIdx) => {
          const simPct = Math.round((pair.similarity_score || 1.0) * 100);
          return (
            <div key={pIdx} className="card" style={{ padding: '1rem 1.15rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.6rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                    Pair #{pIdx + 1}:
                  </span>
                  <span className="font-mono" style={{ color: '#4ade80', fontSize: '0.8rem' }}>
                    {pair.source_function}()
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>&harr;</span>
                  <span className="font-mono" style={{ color: 'var(--accent-blue)', fontSize: '0.8rem' }}>
                    {pair.target_function}()
                  </span>
                </div>

                <span className={`badge ${simPct >= 85 ? 'badge-high' : 'badge-medium'}`}>
                  {pair.match_type === 'exact_ast' ? '100% Exact AST Twin' : `${simPct}% Structural Match`}
                </span>
              </div>

              {/* Side-by-Side Code Boxes */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                {/* Source Column */}
                <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--bg-inset)' }}>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', padding: '0.4rem 0.75rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-surface-elevated)', display: 'flex', justifyContent: 'space-between' }}>
                    <span className="font-mono">{pair.source_file || 'unknown'}</span>
                    <span>{pair.source_lines ? `Lines ${pair.source_lines[0]}–${pair.source_lines[1]}` : ''}</span>
                  </div>
                  <pre style={{
                    padding: '0.75rem',
                    fontSize: '0.74rem',
                    color: 'var(--text-primary)',
                    overflowX: 'auto',
                    maxHeight: '260px',
                    lineHeight: 1.45,
                    margin: 0
                  }}>
                    <code>{pair.source_code}</code>
                  </pre>
                </div>

                {/* Target Column */}
                <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--bg-inset)' }}>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', padding: '0.4rem 0.75rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-surface-elevated)', display: 'flex', justifyContent: 'space-between' }}>
                    <span className="font-mono">{pair.target_file || 'unknown'}</span>
                    <span style={{ color: 'var(--accent-blue)' }}>Reference Repo</span>
                  </div>
                  <pre style={{
                    padding: '0.75rem',
                    fontSize: '0.74rem',
                    color: 'var(--text-primary)',
                    overflowX: 'auto',
                    maxHeight: '260px',
                    lineHeight: 1.45,
                    margin: 0
                  }}>
                    <code>{pair.target_code}</code>
                  </pre>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
