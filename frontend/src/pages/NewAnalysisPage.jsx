import React, { useState } from 'react';
import { api } from '../api';

export default function NewAnalysisPage({ onAnalysisCreated, onCancel }) {
  const [activeTab, setActiveTab] = useState('url'); // 'url', 'zip', 'batch'
  
  // URL Form State
  const [repoUrl, setRepoUrl] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [starterRepoUrl, setStarterRepoUrl] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [cloneTimeout, setCloneTimeout] = useState('60');

  // Zip Form State
  const [zipFile, setZipFile] = useState(null);
  const [zipStarterUrl, setZipStarterUrl] = useState('');

  // Batch Form State
  const [batchUrls, setBatchUrls] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmitUrl = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const parsedTimeout = cloneTimeout ? parseInt(cloneTimeout, 10) : null;
      const payload = {
        repo_url: repoUrl.trim(),
        access_token: accessToken.trim() || null,
        starter_repo_url: starterRepoUrl.trim() || null,
        start_date: startDate ? new Date(startDate).toISOString() : null,
        end_date: endDate ? new Date(endDate).toISOString() : null,
        clone_timeout_seconds: (parsedTimeout && !isNaN(parsedTimeout)) ? parsedTimeout : null,
      };
      const res = await api.submitGitUrl(payload);
      onAnalysisCreated(res.id);
    } catch (err) {
      setError(err.message || 'Failed to submit Git URL');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitZip = async (e) => {
    e.preventDefault();
    if (!zipFile) {
      setError('Please select a .zip archive');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const res = await api.submitZip(zipFile, zipStarterUrl.trim() || null);
      onAnalysisCreated(res.id);
    } catch (err) {
      setError(err.message || 'Failed to submit zip file');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitBatch = async (e) => {
    e.preventDefault();
    const urls = batchUrls.split('\n').map(u => u.trim()).filter(Boolean);
    if (urls.length < 2) {
      setError('Batch mode requires at least 2 repository URLs');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const parsedTimeout = cloneTimeout ? parseInt(cloneTimeout, 10) : null;
      // Submit each URL and navigate to the first created one
      let firstId = null;
      for (const url of urls) {
        const res = await api.submitGitUrl({
          repo_url: url,
          clone_timeout_seconds: (parsedTimeout && !isNaN(parsedTimeout)) ? parsedTimeout : null,
        });
        if (!firstId) firstId = res.id;
      }
      onAnalysisCreated(firstId);
    } catch (err) {
      setError(err.message || 'Failed to submit batch');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container page-content" style={{ maxWidth: '800px' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <button onClick={onCancel} className="btn btn-secondary" style={{ marginBottom: '1rem', padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}>
          &larr; Back to Dashboard
        </button>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.025em' }}>
          Submit Repository for Triage Analysis
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
          Choose Git URL, Zip archive, or Batch mode to inspect commit history and AST similarity.
        </p>
      </div>

      {error && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.35)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.85rem 1rem',
          color: '#fca5a5',
          fontSize: '0.84rem',
          marginBottom: '1.35rem'
        }}>
          {error}
        </div>
      )}

      {/* Segmented Mode Tabs */}
      <div className="tab-bar" style={{ marginBottom: '1.35rem', width: 'fit-content', maxWidth: '100%' }}>
        <button
          onClick={() => { setActiveTab('url'); setError(null); }}
          className={`tab-btn ${activeTab === 'url' ? 'active' : ''}`}
        >
          Git Repository URL
        </button>

        <button
          onClick={() => { setActiveTab('zip'); setError(null); }}
          className={`tab-btn ${activeTab === 'zip' ? 'active' : ''}`}
        >
          Zip Archive Upload
        </button>

        <button
          onClick={() => { setActiveTab('batch'); setError(null); }}
          className={`tab-btn ${activeTab === 'batch' ? 'active' : ''}`}
        >
          Batch Submissions
        </button>
      </div>

      {/* Form Content */}
      <div className="card" style={{ padding: '1.75rem' }}>
        {activeTab === 'url' && (
          <form onSubmit={handleSubmitUrl}>
            <div className="form-group">
              <label className="form-label">Public or Private Git URL *</label>
              <input
                type="url"
                required
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                className="form-input"
                placeholder="https://github.com/username/project.git"
              />
              <span className="form-hint">
                Full commit history is cloned using Git CLI without hitting GitHub API rate limits.
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Personal Access Token (Optional)</label>
                <input
                  type="password"
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                  className="form-input"
                  placeholder="For private repos (cleared after clone)"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Starter / Template Repo (Optional)</label>
                <input
                  type="url"
                  value={starterRepoUrl}
                  onChange={(e) => setStarterRepoUrl(e.target.value)}
                  className="form-input"
                  placeholder="https://github.com/course/hw1-starter.git"
                />
              </div>
            </div>

            <div style={{
              borderTop: '1px solid var(--border-color)',
              paddingTop: '1.15rem',
              marginTop: '0.25rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '1rem'
            }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Start Date Filter</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Deadline / End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Clone Timeout (10–600s)</label>
                <input
                  type="number"
                  min="10"
                  max="600"
                  value={cloneTimeout}
                  onChange={(e) => setCloneTimeout(e.target.value)}
                  className="form-input"
                  placeholder="60"
                />
              </div>
            </div>

            <span className="form-hint" style={{ marginBottom: '1rem' }}>
              Increase timeout (e.g. 180–300s) for large repositories (&gt;20 MB) or slower networks.
            </span>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.72rem', marginTop: '0.5rem', fontSize: '0.9rem' }}
            >
              {loading ? 'Submitting & Queueing Clone...' : 'Analyze Git Repository'}
            </button>
          </form>
        )}

        {activeTab === 'zip' && (
          <form onSubmit={handleSubmitZip}>
            <div className="form-group">
              <label className="form-label">Select .zip Archive *</label>
              <div style={{
                background: 'var(--bg-inset)',
                border: '1px dashed var(--border-strong)',
                borderRadius: 'var(--radius-md)',
                padding: '1.1rem'
              }}>
                <input
                  type="file"
                  required
                  accept=".zip"
                  onChange={(e) => setZipFile(e.target.files[0] || null)}
                  style={{ width: '100%', color: 'var(--text-primary)', fontSize: '0.84rem' }}
                />
              </div>
              <span className="form-hint">
                <strong>Note:</strong> Including the hidden <code>.git</code> folder enables Full History mode; otherwise it runs in similarity-only mode.
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Starter / Template Repo to Exclude (Optional)</label>
              <input
                type="url"
                value={zipStarterUrl}
                onChange={(e) => setZipStarterUrl(e.target.value)}
                className="form-input"
                placeholder="https://github.com/course/hw1-starter.git"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.72rem', marginTop: '0.5rem', fontSize: '0.9rem' }}
            >
              {loading ? 'Uploading & Extracting...' : 'Upload & Analyze Archive'}
            </button>
          </form>
        )}

        {activeTab === 'batch' && (
          <form onSubmit={handleSubmitBatch}>
            <div className="form-group">
              <label className="form-label">Repository URLs (One per line) *</label>
              <textarea
                required
                rows={5}
                value={batchUrls}
                onChange={(e) => setBatchUrls(e.target.value)}
                className="form-input font-mono"
                placeholder={"https://github.com/student1/project.git\nhttps://github.com/student2/project.git\nhttps://github.com/student3/project.git"}
                style={{ resize: 'vertical' }}
              />
              <span className="form-hint">
                Analyzes each repository and computes all-pairs structural similarity matches.
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Clone Timeout in Seconds (Optional, 10–600s)</label>
              <input
                type="number"
                min="10"
                max="600"
                value={cloneTimeout}
                onChange={(e) => setCloneTimeout(e.target.value)}
                className="form-input"
                placeholder="60"
              />
              <span className="form-hint">Default is 60s per repository.</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.72rem', marginTop: '0.5rem', fontSize: '0.9rem' }}
            >
              {loading ? 'Queueing Batch Analyses...' : 'Start Batch Analysis'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
