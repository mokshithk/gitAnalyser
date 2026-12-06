import React, { useState, useEffect } from 'react';
import { api } from '../api';

export default function Navbar({ user, onNavigate, onLogout, currentPage }) {
  const [usage, setUsage] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('cp_theme') || 'default');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cp_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'default' ? 'midnight' : theme === 'midnight' ? 'high-contrast' : 'default';
    setTheme(next);
  };

  useEffect(() => {
    if (user) {
      api.getUsage()
        .then(data => setUsage(data))
        .catch(() => {});
    }
  }, [user, currentPage]);

  const themeLabel = theme === 'high-contrast' ? 'Contrast' : theme === 'midnight' ? 'Midnight' : 'Slate';

  return (
    <nav className="navbar">
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        {/* Brand */}
        <div
          onClick={() => onNavigate('dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', cursor: 'pointer' }}
        >
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #22c55e 0%, #0ea5e9 100%)',
            boxShadow: '0 2px 12px rgba(34, 197, 94, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            color: '#052e16',
            fontSize: '0.9rem',
            letterSpacing: '-0.03em'
          }}>
            CP
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontWeight: 700, fontSize: '1.08rem', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              CodeProvenance
            </span>
            <span style={{
              fontSize: '0.65rem',
              color: 'var(--accent-blue)',
              background: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.22)',
              padding: '0.08rem 0.4rem',
              borderRadius: '4px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600
            }}>
              TRIAGE
            </span>
          </div>
        </div>

        {/* Navigation & Account Actions */}
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => onNavigate('dashboard')}
              className="btn btn-secondary"
              style={{
                padding: '0.42rem 0.85rem',
                fontSize: '0.82rem',
                background: currentPage === 'dashboard' ? 'var(--bg-surface-elevated)' : 'transparent',
                borderColor: currentPage === 'dashboard' ? 'var(--accent-blue)' : 'var(--border-color)',
                color: currentPage === 'dashboard' ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              Dashboard
            </button>

            <button
              onClick={() => onNavigate('new')}
              className="btn btn-primary"
              style={{ padding: '0.42rem 0.9rem', fontSize: '0.82rem' }}
            >
              + New Analysis
            </button>

            {usage && (
              <span
                className="badge"
                style={{
                  background: 'var(--bg-inset)',
                  border: '1px solid var(--border-color)',
                  color: usage.scans_remaining <= 3 && usage.role !== 'admin' ? '#fca5a5' : 'var(--accent-blue)',
                  padding: '0.36rem 0.65rem',
                  fontSize: '0.7rem',
                }}
                title={`Hourly quota: ${usage.scans_used} scans used out of ${usage.scans_limit} per hour`}
              >
                {usage.role === 'admin' ? 'Unlimited' : `${usage.scans_remaining}/${usage.scans_limit} left`}
              </span>
            )}

            <div style={{
              background: 'var(--bg-inset)',
              border: '1px solid var(--border-color)',
              padding: '0.32rem 0.7rem',
              borderRadius: '9999px',
              fontSize: '0.78rem',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem'
            }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--accent-green)' }} />
              <span>{user.email}</span>
              {user.role === 'admin' && (
                <span style={{
                  background: 'rgba(56, 189, 248, 0.18)',
                  color: '#7dd3fc',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  fontSize: '0.62rem',
                  fontWeight: 600,
                  padding: '0.06rem 0.35rem',
                  borderRadius: '4px',
                  fontFamily: 'var(--font-mono)'
                }}>
                  ADMIN
                </span>
              )}
            </div>

            <button
              onClick={toggleTheme}
              className="btn btn-secondary"
              style={{ padding: '0.38rem 0.68rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}
              title={`Switch visual theme (Current: ${theme})`}
            >
              {themeLabel}
            </button>

            <button
              onClick={onLogout}
              className="btn btn-secondary"
              style={{ padding: '0.38rem 0.78rem', fontSize: '0.78rem' }}
              title="Log out of account"
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
