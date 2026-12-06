import React, { useState, useEffect } from 'react';
import { api } from '../api';
import DisclaimerBanner from '../components/DisclaimerBanner';
import LimitationsPanel from '../components/LimitationsPanel';
import CommitTimeline from '../components/CommitTimeline';
import ActivityHeatmap from '../components/ActivityHeatmap';
import CodeGrowthChart from '../components/CodeGrowthChart';
import FlagsList from '../components/FlagsList';
import MatchViewer from '../components/MatchViewer';

export default function AnalysisDetailPage({ analysisId, onBack }) {
  const [analysis, setAnalysis] = useState(null);
  const [commits, setCommits] = useState([]);
  const [flags, setFlags] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('flags'); // 'flags', 'timeline', 'growth', 'similarity', 'commits'
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [rerunning, setRerunning] = useState(false);
  const [copiedSource, setCopiedSource] = useState(false);
  const [showExcluded, setShowExcluded] = useState(false);
  const [commitSearch, setCommitSearch] = useState('');
  const [selectedAuthor, setSelectedAuthor] = useState('ALL');
  const [loadingMoreCommits, setLoadingMoreCommits] = useState(false);

  const fetchAnalysisData = async () => {
    try {
      const a = await api.getAnalysis(analysisId);
      setAnalysis(a);

      if (a.status === 'done') {
        const [commRes, flgRes, matchRes] = await Promise.all([
          api.getCommits(analysisId, 500, 0),
          api.getFlags(analysisId),
          api.getMatches(analysisId),
        ]);
        setCommits(commRes);
        setFlags(flgRes);
        setMatches(matchRes);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch analysis details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysisData();
    const interval = setInterval(() => {
      if (analysis && ['queued', 'cloning', 'parsing', 'comparing'].includes(analysis.status)) {
        fetchAnalysisData();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [analysisId, analysis?.status]);

  const handleUpdateFlag = async (flagId, payload) => {
    const updated = await api.updateFlag(analysisId, flagId, payload);
    setFlags(flags.map(f => f.id === flagId ? updated : f));
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await api.downloadPdf(analysisId);
    } catch (err) {
      alert('Failed to generate PDF report: ' + err.message);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadJson = async () => {
    try {
      await api.downloadJsonReport(analysisId);
    } catch (err) {
      alert('Failed to export JSON report: ' + err.message);
    }
  };

  const handleRerun = async () => {
    setRerunning(true);
    try {
      const updated = await api.rerunAnalysis(analysisId);
      setAnalysis(updated);
    } catch (err) {
      alert('Failed to re-run analysis: ' + err.message);
    } finally {
      setRerunning(false);
    }
  };

  const handleCopySource = async () => {
    if (!analysis?.source) return;
    try {
      await navigator.clipboard.writeText(analysis.source);
      setCopiedSource(true);
      setTimeout(() => setCopiedSource(false), 1800);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  const handleLoadMoreCommits = async () => {
    setLoadingMoreCommits(true);
    try {
      const nextBatch = await api.getCommits(analysisId, 500, commits.length);
      if (nextBatch.length > 0) {
        setCommits(prev => [...prev, ...nextBatch]);
      }
    } catch (err) {
      alert('Failed to load more commits: ' + err.message);
    } finally {
      setLoadingMoreCommits(false);
    }
  };

  if (loading && !analysis) {
    return (
      <div className="container page-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem', padding: '4rem 1.5rem', color: 'var(--text-secondary)' }}>
        <div className="spinner" />
        <span style={{ fontSize: '0.875rem' }}>Loading analysis #{analysisId}...</span>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="container page-content">
        <button onClick={onBack} className="btn btn-secondary" style={{ marginBottom: '1rem', fontSize: '0.82rem' }}>
          &larr; Back to Dashboard
        </button>
        <div className="card" style={{ color: '#fca5a5', borderColor: 'rgba(239, 68, 68, 0.35)' }}>
          Error: {error || 'Analysis not found'}
        </div>
      </div>
    );
  }

  const opts = analysis.options || {};
  const commitMetrics = opts.commit_metrics || {};
  const isFailed = analysis.status === 'failed';
  const priority = isFailed ? 'NOT ANALYZED' : (opts.review_priority || (analysis.status === 'done' ? 'CLEAN' : 'PENDING'));
  const isRunning = ['queued', 'cloning', 'parsing', 'comparing'].includes(analysis.status);

  const priorityColors = {
    HIGH: 'badge-high',
    MEDIUM: 'badge-medium',
    LOW: 'badge-low',
    CLEAN: 'badge-clean',
    'NOT ANALYZED': 'badge-neutral',
    PENDING: 'badge-low',
  };

  const statusColor = analysis.status === 'done' ? '#4ade80' : isFailed ? '#fca5a5' : 'var(--accent-blue)';

  return (
    <div className="container page-content">
      {/* Top Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <button onClick={onBack} className="btn btn-secondary" style={{ padding: '0.42rem 0.85rem', fontSize: '0.8rem' }}>
          &larr; Back to Dashboard
        </button>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {isFailed && analysis.input_type === 'git_url' && (
            <button
              onClick={handleRerun}
              disabled={rerunning}
              className="btn btn-primary"
              style={{ fontSize: '0.8rem' }}
            >
              {rerunning ? 'Re-queuing...' : 'Re-run Analysis'}
            </button>
          )}

          {analysis.status === 'done' && (
            <>
              <button
                onClick={handleDownloadJson}
                className="btn btn-secondary"
                style={{ fontSize: '0.8rem' }}
              >
                Export JSON
              </button>
              <button
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="btn btn-secondary"
                style={{ borderColor: 'rgba(56, 189, 248, 0.4)', color: 'var(--accent-blue)' }}
              >
                <svg style={{ width: '15px', height: '15px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                {downloadingPdf ? 'Generating PDF...' : 'Download PDF Triage Report'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Title Banner */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.55rem' }}>
              <span className={`badge ${isFailed ? 'badge-neutral' : (priorityColors[priority] || 'badge-low')}`}>
                {priority} {isFailed ? '' : 'PRIORITY'}
              </span>
              {!isFailed && (
                <span className="badge badge-neutral" style={{ background: 'var(--bg-inset)' }}>
                  {analysis.mode === 'full' ? 'Full History Mode' : 'Similarity Only Mode'}
                </span>
              )}
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                ID #{analysis.id}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-primary)', wordBreak: 'break-all', margin: 0, letterSpacing: '-0.02em' }}>
                {analysis.source}
              </h1>
              <button
                onClick={handleCopySource}
                className="btn btn-secondary"
                title="Copy repository source"
                style={{ padding: '0.22rem 0.6rem', fontSize: '0.72rem' }}
              >
                {copiedSource ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          <div style={{
            background: 'var(--bg-inset)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            padding: '0.55rem 0.85rem',
            textAlign: 'right'
          }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>
              Pipeline Status
            </div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontWeight: 600,
              fontSize: '0.85rem',
              fontFamily: 'var(--font-mono)',
              color: statusColor
            }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: statusColor,
                animation: isRunning ? 'pulse 1.2s infinite' : 'none'
              }} />
              {analysis.status.toUpperCase()}
            </div>
          </div>
        </div>

        {/* Stepper Progress Bar */}
        {isRunning && (
          <div style={{ marginTop: '1.4rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.55rem' }}>
              Running pipeline stages...
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
              {['cloning', 'parsing', 'comparing', 'done'].map((stage) => {
                const stages = ['queued', 'cloning', 'parsing', 'comparing', 'done'];
                const currentIdx = stages.indexOf(analysis.status);
                const thisIdx = stages.indexOf(stage);
                const isPassed = currentIdx >= thisIdx;
                return (
                  <div key={stage} style={{
                    padding: '0.5rem',
                    background: isPassed ? 'rgba(56, 189, 248, 0.14)' : 'var(--bg-inset)',
                    border: isPassed ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-sm)',
                    textAlign: 'center',
                    fontSize: '0.73rem',
                    fontFamily: 'var(--font-mono)',
                    color: isPassed ? 'var(--accent-blue)' : 'var(--text-muted)',
                    fontWeight: 600
                  }}>
                    {stage.toUpperCase()}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {isFailed && (
          <div style={{
            marginTop: '1rem',
            padding: '0.8rem 1rem',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: 'var(--radius-sm)',
            color: '#fca5a5',
            fontSize: '0.84rem'
          }}>
            <strong>Analysis Failed:</strong> {analysis.error_message}
          </div>
        )}
      </div>

      {/* Mandatory Human Review Disclaimer */}
      <DisclaimerBanner />

      {/* Quick Telemetry Cards */}
      {analysis.status === 'done' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="card" style={{ padding: '1rem 1.2rem', borderTop: '2px solid var(--accent-blue)' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Commits</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', marginTop: '0.25rem' }}>
              {commitMetrics.total_commits || (analysis.mode === 'full' ? commits.length : 'N/A')}
            </div>
          </div>

          <div className="card" style={{ padding: '1rem 1.2rem', borderTop: '2px solid var(--accent-green)' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Final Net Lines</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#4ade80', fontFamily: 'var(--font-mono)', marginTop: '0.25rem' }}>
              {commitMetrics.final_codebase_lines ?? 'N/A'}
            </div>
          </div>

          <div className="card" style={{ padding: '1rem 1.2rem', borderTop: `2px solid ${flags.length > 0 ? 'var(--sev-medium)' : 'var(--sev-clean)'}` }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Flags Triggered</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: flags.length > 0 ? '#fcd34d' : '#4ade80', fontFamily: 'var(--font-mono)', marginTop: '0.25rem' }}>
              {flags.length}
            </div>
          </div>

          <div className="card" style={{ padding: '1rem 1.2rem', borderTop: '2px solid var(--border-strong)' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Similarity Matches</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: matches.length > 0 ? 'var(--accent-blue)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '0.25rem' }}>
              {matches.length}
            </div>
          </div>
        </div>
      )}

      {/* Source Code Filtering & Excluded Artifacts Notification */}
      {analysis.status === 'done' && commitMetrics.excluded_summary && commitMetrics.excluded_summary.total_excluded_lines > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', flexWrap: 'wrap', gap: '0.5rem' }} onClick={() => setShowExcluded(!showExcluded)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--accent-blue)', fontSize: '0.88rem', fontWeight: 600 }}>
                Source Code Filtering & Excluded Artifacts
              </span>
              <span className="badge badge-neutral">
                {commitMetrics.excluded_summary.total_excluded_lines.toLocaleString()} lines ignored ({commitMetrics.excluded_summary.total_excluded_files} files)
              </span>
            </div>
            <button type="button" className="btn btn-secondary" style={{ padding: '0.22rem 0.6rem', fontSize: '0.74rem' }}>
              {showExcluded ? 'Hide Details' : 'View Excluded'}
            </button>
          </div>

          {showExcluded && (
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                Non-source artifacts (node_modules, venv, lockfiles, minified files, images, fonts, and large data dumps) are excluded from commit telemetry to prevent false burst anomalies:
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                {Object.entries(commitMetrics.excluded_summary.categories_breakdown || {}).map(([cat, lines]) => (
                  <div key={cat} style={{ background: 'var(--bg-inset)', border: '1px solid var(--border-color)', padding: '0.32rem 0.65rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{cat}:</span> <span style={{ color: '#fcd34d', fontWeight: 600 }}>+{lines.toLocaleString()} L</span>
                  </div>
                ))}
              </div>

              {commitMetrics.excluded_summary.sample_excluded && commitMetrics.excluded_summary.sample_excluded.length > 0 && (
                <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                  <table className="data-table" style={{ fontSize: '0.76rem' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '0.5rem 0.75rem' }}>Commit</th>
                        <th style={{ padding: '0.5rem 0.75rem' }}>Excluded File Path</th>
                        <th style={{ padding: '0.5rem 0.75rem' }}>Lines</th>
                        <th style={{ padding: '0.5rem 0.75rem' }}>Exclusion Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {commitMetrics.excluded_summary.sample_excluded.map((item, idx) => (
                        <tr key={idx}>
                          <td style={{ padding: '0.45rem 0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-blue)' }}>{item.commit}</td>
                          <td style={{ padding: '0.45rem 0.75rem', wordBreak: 'break-all', color: 'var(--text-primary)' }}>{item.file}</td>
                          <td style={{ padding: '0.45rem 0.75rem', color: '#fca5a5', fontFamily: 'var(--font-mono)' }}>+{item.lines.toLocaleString()}</td>
                          <td style={{ padding: '0.45rem 0.75rem', color: 'var(--text-secondary)' }}>{item.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* View Tabs */}
      {analysis.status === 'done' && (
        <div>
          <div className="tab-bar" style={{ marginBottom: '1.5rem' }}>
            <button
              onClick={() => setActiveTab('flags')}
              className={`tab-btn ${activeTab === 'flags' ? 'active' : ''}`}
            >
              Flags & Viva Questions ({flags.length})
            </button>

            {analysis.mode === 'full' && (
              <>
                <button
                  onClick={() => setActiveTab('timeline')}
                  className={`tab-btn ${activeTab === 'timeline' ? 'active' : ''}`}
                >
                  Timeline & Heatmap
                </button>

                <button
                  onClick={() => setActiveTab('growth')}
                  className={`tab-btn ${activeTab === 'growth' ? 'active' : ''}`}
                >
                  Code Growth Curve
                </button>
              </>
            )}

            <button
              onClick={() => setActiveTab('similarity')}
              className={`tab-btn ${activeTab === 'similarity' ? 'active' : ''}`}
            >
              AST Similarity & Match Viewer ({matches.length})
            </button>

            {analysis.mode === 'full' && (
              <button
                onClick={() => setActiveTab('commits')}
                className={`tab-btn ${activeTab === 'commits' ? 'active' : ''}`}
              >
                Raw Commits ({commitMetrics.total_commits || commits.length})
              </button>
            )}
          </div>

          {/* Tab Panes */}
          {activeTab === 'flags' && (
            <FlagsList flags={flags} onUpdateFlag={handleUpdateFlag} />
          )}

          {activeTab === 'timeline' && analysis.mode === 'full' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="card">
                <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.9rem' }}>
                  24-Hour x 7-Day Activity Heatmap
                </h3>
                <ActivityHeatmap matrix={commitMetrics.heatmap} />
              </div>

              <div className="card">
                <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem' }}>
                  Chronological Commit Timeline (Bubble size = Diff Volume)
                </h3>
                <CommitTimeline
                  commits={commits}
                  bursts={commitMetrics.bursts}
                  largeShareCommits={commitMetrics.large_share_commits}
                />
              </div>
            </div>
          )}

          {activeTab === 'growth' && analysis.mode === 'full' && (
            <div className="card">
              <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem' }}>
                Cumulative Codebase Growth Timeline
              </h3>
              <CodeGrowthChart timeline={commitMetrics.growth_timeline} />
            </div>
          )}

          {activeTab === 'similarity' && (
            <MatchViewer matches={matches} />
          )}

          {activeTab === 'commits' && analysis.mode === 'full' && (() => {
            const uniqueAuthors = Array.from(new Set(commits.map(c => c.author_name).filter(Boolean)));
            const filteredCommits = commits.filter(c => {
              const matchesSearch = !commitSearch ||
                c.message.toLowerCase().includes(commitSearch.toLowerCase()) ||
                c.sha.toLowerCase().includes(commitSearch.toLowerCase());
              const matchesAuthor = selectedAuthor === 'ALL' || c.author_name === selectedAuthor;
              return matchesSearch && matchesAuthor;
            });

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Search & Author Filters */}
                <div className="card" style={{ padding: '0.85rem 1rem', display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '0.75rem', flex: 1, minWidth: '260px', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Search commits by message or SHA..."
                      value={commitSearch}
                      onChange={(e) => setCommitSearch(e.target.value)}
                      style={{ flex: 1, minWidth: '180px', padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
                    />
                    <select
                      className="form-input"
                      value={selectedAuthor}
                      onChange={(e) => setSelectedAuthor(e.target.value)}
                      style={{ width: 'auto', minWidth: '170px', padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
                    >
                      <option value="ALL">All Authors ({commits.length})</option>
                      {uniqueAuthors.map(auth => (
                        <option key={auth} value={auth}>{auth}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Showing <strong>{filteredCommits.length}</strong> of {commitMetrics.total_commits || commits.length} commits
                    </span>
                    {(commitMetrics.total_commits || 0) > commits.length && (
                      <button
                        onClick={handleLoadMoreCommits}
                        disabled={loadingMoreCommits}
                        className="btn btn-secondary"
                        style={{ padding: '0.32rem 0.65rem', fontSize: '0.74rem', borderColor: 'rgba(56, 189, 248, 0.4)', color: 'var(--accent-blue)' }}
                      >
                        {loadingMoreCommits ? 'Loading...' : `Load More (${(commitMetrics.total_commits || 0) - commits.length} left)`}
                      </button>
                    )}
                    <button
                      onClick={() => api.downloadCommitsCsv(analysisId).catch(err => alert(err.message))}
                      className="btn btn-secondary"
                      style={{ padding: '0.32rem 0.65rem', fontSize: '0.74rem' }}
                    >
                      Export CSV
                    </button>
                    {(commitSearch || selectedAuthor !== 'ALL') && (
                      <button
                        onClick={() => { setCommitSearch(''); setSelectedAuthor('ALL'); }}
                        className="btn btn-secondary"
                        style={{ padding: '0.32rem 0.6rem', fontSize: '0.74rem' }}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="data-table" style={{ fontSize: '0.8rem' }}>
                      <thead>
                        <tr>
                          <th style={{ padding: '0.7rem 1rem' }}>SHA</th>
                          <th style={{ padding: '0.7rem 1rem' }}>Author</th>
                          <th style={{ padding: '0.7rem 1rem' }}>Date</th>
                          <th style={{ padding: '0.7rem 1rem' }}>Changes</th>
                          <th style={{ padding: '0.7rem 1rem' }}>Message</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCommits.length === 0 ? (
                          <tr>
                            <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                              No commits match the search filter.
                            </td>
                          </tr>
                        ) : (
                          filteredCommits.map((c) => (
                            <tr key={c.sha}>
                              <td className="font-mono" style={{ padding: '0.65rem 1rem', color: 'var(--accent-blue)' }}>{c.sha.substring(0, 7)}</td>
                              <td style={{ padding: '0.65rem 1rem', color: 'var(--text-primary)' }}>{c.author_name}</td>
                              <td style={{ padding: '0.65rem 1rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{new Date(c.commit_date).toLocaleString()}</td>
                              <td className="font-mono" style={{ padding: '0.65rem 1rem', whiteSpace: 'nowrap' }}>
                                <span style={{ color: '#4ade80' }}>+{c.lines_added}</span>{' '}
                                <span style={{ color: '#fca5a5' }}>-{c.lines_deleted}</span>
                              </td>
                              <td style={{ padding: '0.65rem 1rem', color: 'var(--text-secondary)' }}>{c.message}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Limitations Panel */}
      <LimitationsPanel />
    </div>
  );
}
