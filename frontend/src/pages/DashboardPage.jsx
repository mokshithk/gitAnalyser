import React, { useState, useEffect } from 'react';
import { api } from '../api';

export default function DashboardPage({ onSelectAnalysis, onNewAnalysis }) {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');

  const loadData = async () => {
    try {
      const data = await api.listAnalyses({
        status: statusFilter,
        mode: modeFilter,
        search: search.trim(),
      });
      setAnalyses(data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load analyses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData();
    }, 5000);
    return () => clearInterval(interval);
  }, [statusFilter, modeFilter, search]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!confirm(`Delete analysis #${id}?`)) return;
    try {
      await api.deleteAnalysis(id);
      setAnalyses(analyses.filter(a => a.id !== id));
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  const getPriorityValue = (a) => {
    if (a.status === 'failed') return 'NOT ANALYZED';
    return a.options?.review_priority || (a.status === 'done' ? 'CLEAN' : 'PENDING');
  };

  const getPriorityBadge = (a) => {
    if (a.status === 'failed') {
      return <span className="badge badge-neutral">NOT ANALYZED</span>;
    }
    const priority = getPriorityValue(a);
    const classes = {
      HIGH: 'badge-high',
      MEDIUM: 'badge-medium',
      LOW: 'badge-low',
      CLEAN: 'badge-clean',
      PENDING: 'badge-low',
    };
    return <span className={`badge ${classes[priority] || 'badge-neutral'}`}>{priority}</span>;
  };

  const getStatusBadge = (status) => {
    const isRunning = ['queued', 'cloning', 'parsing', 'comparing'].includes(status);
    const color = status === 'done' ? '#4ade80' : status === 'failed' ? '#fca5a5' : '#38bdf8';
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.45rem',
        fontSize: '0.75rem',
        fontFamily: 'var(--font-mono)',
        fontWeight: 500,
        color
      }}>
        <span style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          background: color,
          animation: isRunning ? 'pulse 1.4s infinite' : 'none'
        }} />
        {status.toUpperCase()}
      </span>
    );
  };

  const summaryCounts = {
    total: analyses.length,
    high: analyses.filter(a => getPriorityValue(a) === 'HIGH').length,
    clean: analyses.filter(a => getPriorityValue(a) === 'CLEAN').length,
    failed: analyses.filter(a => a.status === 'failed').length,
  };

  const visibleAnalyses = priorityFilter
    ? analyses.filter(a => getPriorityValue(a) === priorityFilter)
    : analyses;

  const hasActiveFilters = Boolean(search || statusFilter || modeFilter || priorityFilter);

  const summaryCards = [
    { label: 'Total Scans', value: summaryCounts.total, filterKey: '', accent: 'var(--accent-blue)', textColor: 'var(--text-primary)' },
    { label: 'High Priority', value: summaryCounts.high, filterKey: 'HIGH', accent: 'var(--sev-high)', textColor: '#fca5a5' },
    { label: 'Clean', value: summaryCounts.clean, filterKey: 'CLEAN', accent: 'var(--accent-green)', textColor: '#86efac' },
    { label: 'Failed', value: summaryCounts.failed, filterKey: 'NOT ANALYZED', accent: 'var(--text-muted)', textColor: 'var(--text-secondary)' },
  ];

  return (
    <div className="container page-content">
      {/* Top Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.025em', lineHeight: 1.2 }}>
            Analysis Dashboard
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>
            Review triage priorities, commit pacing telemetry, and structural code similarity.
          </p>
        </div>

        <button onClick={onNewAnalysis} className="btn btn-primary" style={{ padding: '0.6rem 1.2rem' }}>
          + Start New Analysis
        </button>
      </div>

      {error && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.35)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.8rem 1rem',
          color: '#fca5a5',
          fontSize: '0.82rem',
          marginBottom: '1.25rem'
        }}>
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {summaryCards.map((sc) => {
          const isActive = sc.filterKey === '' ? priorityFilter === '' : priorityFilter === sc.filterKey;
          return (
            <div
              key={sc.label}
              onClick={() => {
                if (sc.filterKey === '') setPriorityFilter('');
                else setPriorityFilter(priorityFilter === sc.filterKey ? '' : sc.filterKey);
              }}
              className="card-interactive"
              style={{
                borderTop: `2px solid ${sc.accent}`,
                borderColor: isActive && sc.filterKey !== '' ? sc.accent : undefined,
                boxShadow: isActive ? `0 0 0 1px ${sc.accent}40, var(--shadow-card)` : undefined,
              }}
            >
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {sc.label}
              </div>
              <div className="font-mono" style={{ fontSize: '1.65rem', fontWeight: 700, color: sc.textColor, marginTop: '0.3rem', lineHeight: 1.1 }}>
                {sc.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '0.9rem 1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: '220px' }}>
            <input
              type="text"
              placeholder="Search repository URL or archive..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input"
            />
          </div>

          <div style={{ minWidth: '150px' }}>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="form-input"
            >
              <option value="">All Priorities</option>
              <option value="HIGH">High Priority</option>
              <option value="MEDIUM">Medium Priority</option>
              <option value="LOW">Low Priority</option>
              <option value="CLEAN">Clean</option>
              <option value="NOT ANALYZED">Not Analyzed</option>
            </select>
          </div>

          <div style={{ minWidth: '145px' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="form-input"
            >
              <option value="">All Statuses</option>
              <option value="done">Done</option>
              <option value="cloning">Cloning</option>
              <option value="parsing">Parsing</option>
              <option value="comparing">Comparing</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <div style={{ minWidth: '155px' }}>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="form-input"
            >
              <option value="">All Modes</option>
              <option value="full">Full (Git History)</option>
              <option value="similarity_only">Similarity Only</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              onClick={() => {
                setSearch('');
                setPriorityFilter('');
                setStatusFilter('');
                setModeFilter('');
              }}
              className="btn btn-secondary"
              style={{ fontSize: '0.8rem', padding: '0.55rem 0.9rem' }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Analyses Table */}
      {loading && analyses.length === 0 ? (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', padding: '3.5rem', color: 'var(--text-secondary)' }}>
          <div className="spinner" />
          <span style={{ fontSize: '0.875rem' }}>Loading analyses...</span>
        </div>
      ) : visibleAnalyses.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
          <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.45rem' }}>
            {hasActiveFilters ? 'No analyses match current filters' : 'No analyses submitted yet'}
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.35rem', maxWidth: '460px', marginInline: 'auto' }}>
            {hasActiveFilters
              ? 'Try clearing or adjusting your filter criteria.'
              : 'Submit a public or private Git URL or upload a zip archive to triage code provenance.'}
          </p>
          {!hasActiveFilters && (
            <button onClick={onNewAnalysis} className="btn btn-primary">
              Submit First Repository
            </button>
          )}
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ padding: '0.85rem 1.25rem' }}>Source / Repository</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Type & Mode</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Review Priority</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Status</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Date</th>
                  <th style={{ padding: '0.85rem 1.25rem', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleAnalyses.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => onSelectAnalysis(a.id)}
                    className="clickable-row"
                  >
                    <td style={{ padding: '0.95rem 1.25rem', maxWidth: '320px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {a.source}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '0.15rem' }}>
                        ID #{a.id}
                      </div>
                    </td>

                    <td style={{ padding: '0.95rem 1rem' }}>
                      <div style={{ textTransform: 'uppercase', fontSize: '0.72rem', color: 'var(--text-primary)', fontWeight: 600, letterSpacing: '0.03em' }}>
                        {a.input_type === 'git_url' ? 'Git URL' : 'Zip Archive'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: a.status === 'failed' ? 'var(--text-muted)' : a.mode === 'full' ? 'var(--accent-blue)' : 'var(--sev-medium)', marginTop: '0.1rem' }}>
                        {a.status === 'failed' ? 'Failed Ingestion' : (a.mode === 'full' ? 'Full History' : 'Similarity Only')}
                      </div>
                    </td>

                    <td style={{ padding: '0.95rem 1rem' }}>
                      {getPriorityBadge(a)}
                    </td>

                    <td style={{ padding: '0.95rem 1rem' }}>
                      {getStatusBadge(a.status)}
                    </td>

                    <td style={{ padding: '0.95rem 1rem', color: 'var(--text-secondary)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      {new Date(a.created_at).toLocaleDateString()}
                    </td>

                    <td style={{ padding: '0.95rem 1.25rem', textAlign: 'right' }}>
                      <button
                        onClick={(e) => handleDelete(e, a.id)}
                        className="btn btn-danger"
                        style={{ padding: '0.32rem 0.65rem', fontSize: '0.74rem' }}
                        title="Delete analysis"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
