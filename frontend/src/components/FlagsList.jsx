import React, { useState } from 'react';

export default function FlagsList({ flags, onUpdateFlag }) {
  const [editingNotes, setEditingNotes] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [filter, setFilter] = useState('ALL'); // 'ALL', 'OPEN', 'HIGH', 'MEDIUM'

  if (!flags || flags.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2rem', color: '#10b981' }}>
        <svg style={{ width: '32px', height: '32px', margin: '0 auto 0.5rem auto' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        <div style={{ fontWeight: 600 }}>No anomalous flags triggered.</div>
        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Repository pacing and code similarity appear consistent.</div>
      </div>
    );
  }

  const handleExportMarkdown = () => {
    let md = `# CodeProvenance Triage & Viva Interview Guide\n\n`;
    md += `*Generated: ${new Date().toLocaleString()}*\n\n`;
    md += `> **Important**: These questions provide evidence-based conversational signals for technical interviews and triage. Authentic developers will readily explain their architectural choices and code structure.\n\n`;
    md += `---\n\n`;

    flags.forEach((flag, idx) => {
      const ev = flag.evidence || {};
      const qs = ev.questions || [];
      md += `### ${idx + 1}. [${flag.severity.toUpperCase()}] ${flag.title}\n`;
      if (ev.description) {
        md += `**Observation**: ${ev.description}\n\n`;
      }
      if (ev.commits && ev.commits.length > 0) {
        md += `**Flagged Commits**:\n`;
        ev.commits.forEach(c => {
          md += `- \`${c.sha}\`: +${c.lines} lines within ${c.seconds}s${c.share_percentage ? ` (${c.share_percentage}% of code)` : ''}\n`;
        });
        md += `\n`;
      }
      if (qs.length > 0) {
        md += `**Suggested Viva / Interview Questions**:\n`;
        qs.forEach((q, qIdx) => {
          md += `${qIdx + 1}. ${q}\n`;
        });
        md += `\n`;
      }
      md += `---\n\n`;
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'viva_interview_questions.md');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const openCount = flags.filter(f => f.review_status === 'open').length;
  const highCount = flags.filter(f => f.severity === 'high').length;
  const medCount = flags.filter(f => f.severity === 'medium').length;

  const filteredFlags = flags.filter(f => {
    if (filter === 'OPEN') return f.review_status === 'open';
    if (filter === 'HIGH') return f.severity === 'high';
    if (filter === 'MEDIUM') return f.severity === 'medium';
    return true;
  });

  const handleStatusChange = async (flagId, newStatus) => {
    try {
      await onUpdateFlag(flagId, { review_status: newStatus });
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    }
  };

  const handleSaveNote = async (flagId) => {
    setSavingId(flagId);
    try {
      await onUpdateFlag(flagId, { note: editingNotes[flagId] || '' });
    } catch (err) {
      alert('Failed to save note: ' + err.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Filter and Export Bar */}
      <div className="card" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => setFilter('ALL')}
            className="btn btn-secondary"
            style={{
              padding: '0.32rem 0.7rem',
              fontSize: '0.75rem',
              background: filter === 'ALL' ? 'var(--bg-hover)' : 'transparent',
              borderColor: filter === 'ALL' ? 'var(--accent-blue)' : 'var(--border-color)',
              color: filter === 'ALL' ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            All Flags ({flags.length})
          </button>
          <button
            onClick={() => setFilter('OPEN')}
            className="btn btn-secondary"
            style={{
              padding: '0.32rem 0.7rem',
              fontSize: '0.75rem',
              background: filter === 'OPEN' ? 'var(--bg-hover)' : 'transparent',
              borderColor: filter === 'OPEN' ? 'var(--sev-high)' : 'var(--border-color)',
              color: filter === 'OPEN' ? '#fca5a5' : 'var(--text-secondary)'
            }}
          >
            Needs Review ({openCount})
          </button>
          <button
            onClick={() => setFilter('HIGH')}
            className="btn btn-secondary"
            style={{
              padding: '0.32rem 0.7rem',
              fontSize: '0.75rem',
              background: filter === 'HIGH' ? 'var(--bg-hover)' : 'transparent',
              borderColor: filter === 'HIGH' ? 'var(--sev-high)' : 'var(--border-color)',
              color: filter === 'HIGH' ? '#fca5a5' : 'var(--text-secondary)'
            }}
          >
            High Severity ({highCount})
          </button>
          <button
            onClick={() => setFilter('MEDIUM')}
            className="btn btn-secondary"
            style={{
              padding: '0.32rem 0.7rem',
              fontSize: '0.75rem',
              background: filter === 'MEDIUM' ? 'var(--bg-hover)' : 'transparent',
              borderColor: filter === 'MEDIUM' ? 'var(--sev-medium)' : 'var(--border-color)',
              color: filter === 'MEDIUM' ? '#fcd34d' : 'var(--text-secondary)'
            }}
          >
            Medium ({medCount})
          </button>
        </div>

        <button
          onClick={handleExportMarkdown}
          className="btn btn-secondary"
          style={{ padding: '0.35rem 0.8rem', fontSize: '0.75rem', borderColor: 'rgba(56, 189, 248, 0.4)', color: 'var(--accent-blue)' }}
        >
          Export Questions (.md)
        </button>
      </div>

      {filteredFlags.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '1.75rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          No flags match the selected filter.
        </div>
      ) : (
        filteredFlags.map((flag) => {
        const ev = flag.evidence || {};
        const questions = ev.questions || [];
        const isHigh = flag.severity === 'high';
        const isMed = flag.severity === 'medium';
        const badgeClass = isHigh ? 'badge-high' : isMed ? 'badge-medium' : 'badge-low';
        const stripeColor = isHigh ? 'var(--sev-high)' : isMed ? 'var(--sev-medium)' : 'var(--sev-low)';

        return (
          <div
            key={flag.id}
            className="card"
            style={{
              borderLeft: `3px solid ${stripeColor}`,
              borderColor: isHigh ? 'rgba(239, 68, 68, 0.35)' : isMed ? 'rgba(245, 158, 11, 0.3)' : 'var(--border-color)',
              borderLeftColor: stripeColor
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', flexWrap: 'wrap' }}>
                <span className={`badge ${badgeClass}`}>
                  {flag.severity}
                </span>
                <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                  {flag.title}
                </span>
              </div>

              {/* Status Selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Review:</span>
                <select
                  value={flag.review_status}
                  onChange={(e) => handleStatusChange(flag.id, e.target.value)}
                  className="form-input"
                  style={{
                    width: 'auto',
                    padding: '0.25rem 0.55rem',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    color: flag.review_status === 'reviewed' ? '#4ade80' : flag.review_status === 'dismissed' ? 'var(--text-secondary)' : '#fca5a5',
                  }}
                >
                  <option value="open">OPEN (Needs Review)</option>
                  <option value="reviewed">REVIEWED (Verified)</option>
                  <option value="dismissed">DISMISSED (False Alarm)</option>
                </select>
              </div>
            </div>

            {/* Evidence Body */}
            <div style={{ marginTop: '0.8rem', fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {ev.description && <p style={{ marginBottom: '0.45rem', color: 'var(--text-primary)' }}>{ev.description}</p>}
              {ev.commits && ev.commits.length > 0 && (
                <div style={{ marginTop: '0.55rem', marginBottom: '0.65rem', background: 'var(--bg-inset)', padding: '0.7rem 0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                    Burst Commits in Window ({ev.commits.length}):
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {ev.commits.map((c, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                        <span style={{ color: 'var(--accent-blue)' }}>{c.sha}</span>
                        <span style={{ color: '#4ade80' }}>+{c.lines} lines</span>
                        <span style={{ color: 'var(--text-secondary)' }}>within {c.seconds}s</span>
                        {c.share_percentage ? <span style={{ color: '#fcd34d' }}>({c.share_percentage}% of final)</span> : null}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {ev.corroborating_signals && ev.corroborating_signals.length > 0 && (
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Corroborated by:</span>
                  <span style={{ color: '#fca5a5', fontWeight: 600 }}>{ev.corroborating_signals.join(', ')}</span>
                </div>
              )}
              {ev.sha && (
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Commit SHA:</span>
                  <span className="font-mono" style={{ color: 'var(--accent-blue)' }}>{ev.sha}</span>
                </div>
              )}
              {ev.share_percentage && (
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Codebase Fraction:</span>
                  <span style={{ color: '#fcd34d', fontWeight: 600 }}>{ev.share_percentage}% of total code</span>
                </div>
              )}
              {ev.target_ref && (
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Matched Target:</span>
                  <span className="font-mono" style={{ color: 'var(--accent-blue)' }}>{ev.target_ref}</span>
                </div>
              )}
            </div>

            {/* Suggested Interview Questions */}
            {questions.length > 0 && (
              <div style={{ marginTop: '0.85rem', background: 'var(--bg-inset)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent-blue)', marginBottom: '0.4rem' }}>
                  Suggested Follow-up Questions for Viva / Review:
                </div>
                <ul style={{ paddingLeft: '1.2rem', margin: 0 }}>
                  {questions.map((q, qIdx) => (
                    <li key={qIdx} style={{ fontSize: '0.8rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                      {q}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Reviewer Note */}
            <div style={{ marginTop: '0.85rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                type="text"
                placeholder={flag.note ? `Note: ${flag.note}` : "Add an instructor/reviewer note..."}
                defaultValue={flag.note || ''}
                onChange={(e) => setEditingNotes({ ...editingNotes, [flag.id]: e.target.value })}
                className="form-input"
                style={{ padding: '0.42rem 0.65rem', fontSize: '0.8rem', flex: 1 }}
              />
              <button
                onClick={() => handleSaveNote(flag.id)}
                disabled={savingId === flag.id}
                className="btn btn-secondary"
                style={{ padding: '0.42rem 0.8rem', fontSize: '0.76rem' }}
              >
                {savingId === flag.id ? 'Saving...' : 'Save Note'}
              </button>
            </div>
          </div>
        );
      }))}
    </div>
  );
}
