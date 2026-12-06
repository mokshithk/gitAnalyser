import React from 'react';

export default function CommitTimeline({ commits, bursts, largeShareCommits }) {
  if (!commits || commits.length === 0) {
    return <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No commit history available.</div>;
  }

  // Find max lines changed for relative sizing
  const maxLines = Math.max(...commits.map(c => (c.lines_added + c.lines_deleted)), 1);

  const burstShas = new Set((bursts || []).map(b => b.sha));
  const largeShareShas = new Set((largeShareCommits || []).map(l => l.sha));

  return (
    <div style={{ position: 'relative', paddingLeft: '1.5rem', borderLeft: '2px solid var(--border-color)' }}>
      {commits.map((c, idx) => {
        const totalLines = c.lines_added + c.lines_deleted;
        const normalizedSize = Math.max(12, Math.min(30, Math.round(12 + (totalLines / maxLines) * 18)));
        const shortSha = c.sha.substring(0, 7);
        const isBurst = burstShas.has(shortSha);
        const isLargeShare = largeShareShas.has(shortSha);

        let bubbleColor = 'var(--accent-blue)';
        if (isLargeShare || isBurst) bubbleColor = 'var(--sev-high)';
        else if (totalLines > 200) bubbleColor = 'var(--sev-medium)';

        return (
          <div key={c.sha || idx} style={{ marginBottom: '1rem', position: 'relative' }}>
            {/* Sized Timeline Node */}
            <div
              style={{
                position: 'absolute',
                left: `-${normalizedSize / 2 + 25}px`,
                top: '8px',
                width: `${normalizedSize}px`,
                height: `${normalizedSize}px`,
                borderRadius: '50%',
                background: bubbleColor,
                border: '2px solid var(--bg-primary)',
                boxShadow: `0 0 10px ${bubbleColor}45`,
              }}
              title={`Commit ${shortSha}: ${totalLines} lines changed`}
            />

            <div style={{
              background: 'var(--bg-inset)',
              border: isBurst || isLargeShare ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.75rem 1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="font-mono" style={{ background: 'var(--bg-surface-elevated)', color: 'var(--accent-blue)', fontSize: '0.74rem', padding: '0.12rem 0.42rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                    {shortSha}
                  </span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {c.author_name}
                  </span>
                  {c.author_email && (
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      &lt;{c.author_email}&gt;
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  <span style={{ fontSize: '0.75rem', color: '#4ade80', fontFamily: 'var(--font-mono)' }}>
                    +{c.lines_added}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#fca5a5', fontFamily: 'var(--font-mono)' }}>
                    -{c.lines_deleted}
                  </span>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                    {new Date(c.commit_date).toLocaleString()}
                  </span>
                </div>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                {c.message}
              </div>

              {(isBurst || isLargeShare) && (
                <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {isBurst && (
                    <span className="badge badge-high" style={{ fontSize: '0.65rem' }}>
                      Pace Burst
                    </span>
                  )}
                  {isLargeShare && (
                    <span className="badge badge-high" style={{ fontSize: '0.65rem' }}>
                      Large Codebase Share
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
