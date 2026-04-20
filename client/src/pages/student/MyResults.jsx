import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FileText, CheckCircle, XCircle, Clock, Trophy } from 'lucide-react';
import Layout from '../../components/Layout/Layout';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function StudentMyResults() {
  const { user } = useAuth();
  const location = useLocation();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    api.get('/results/me')
      .then(({ data }) => {
        setResults(data);
        // Auto-open freshly submitted result
        if (location.state?.fresh && location.state?.resultId && data.length) {
          openDetail(data[0]._id);
        }
      })
      .catch(() => toast.error('Failed to load results'))
      .finally(() => setLoading(false));
  }, []);

  const openDetail = async (id) => {
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/results/${id}`);
      setDetail(data);
    } catch { toast.error('Failed to load details'); }
    finally { setDetailLoading(false); }
  };

  const avgScore = results.length
    ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length)
    : 0;
  const passCount = results.filter(r => r.passed).length;
  const bestScore = results.length ? Math.max(...results.map(r => r.percentage)) : 0;

  return (
    <Layout title="My Results">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Results</h1>
          <p className="page-subtitle">{user?.name} · {user?.rollNumber}</p>
        </div>
      </div>

      {/* Summary stats */}
      {results.length > 0 && (
        <div className="stats-grid" style={{ marginBottom: 32 }}>
          {[
            { label: 'Exams Taken', value: results.length, icon: FileText, color: 'purple' },
            { label: 'Passed', value: passCount, icon: CheckCircle, color: 'green' },
            { label: 'Avg Score', value: `${avgScore}%`, icon: Trophy, color: 'amber' },
            { label: 'Best Score', value: `${bestScore}%`, icon: Trophy, color: 'blue' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div className="stat-card" key={label}>
              <div className={`stat-icon ${color}`}><Icon size={20} /></div>
              <div>
                <div className="stat-value">{value}</div>
                <div className="stat-label">{label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 64 }}><div className="spinner" /></div>
      ) : results.length === 0 ? (
        <div className="empty-state card">
          <FileText size={48} className="empty-icon" />
          <div className="empty-title">No results yet</div>
          <div className="empty-text">Complete an exam to see your results here.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {results.map((r) => (
            <div key={r._id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 20, cursor: 'pointer', transition: 'all 0.2s' }}
              onClick={() => openDetail(r._id)}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}>
              {/* Score circle */}
              <div style={{
                width: 72, height: 72, borderRadius: '50%', flexShrink: 0,
                background: r.passed ? 'var(--success-bg)' : 'var(--danger-bg)',
                border: `3px solid ${r.passed ? 'var(--success)' : 'var(--danger)'}`,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ fontSize: '1.1rem', fontWeight: 800, color: r.passed ? 'var(--success)' : 'var(--danger)', fontFamily: 'Outfit' }}>
                  {r.percentage}%
                </span>
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                  <h3 style={{ fontWeight: 700, fontSize: '0.95rem' }}>{r.testId?.name}</h3>
                  <span className={`badge ${r.passed ? 'badge-success' : 'badge-danger'}`}>
                    {r.passed ? 'Pass' : 'Fail'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <span>Score: <strong style={{ color: 'var(--text-secondary)' }}>{r.score}/{r.totalQuestions}</strong></span>
                  <span><Clock size={12} style={{ display: 'inline', marginRight: 4 }} />{Math.floor(r.timeTaken / 60)}m {r.timeTaken % 60}s</span>
                  <span>📅 {new Date(r.createdAt).toLocaleDateString()}</span>
                </div>
                {/* Progress bar */}
                <div className="progress-bar" style={{ marginTop: 8, maxWidth: 300 }}>
                  <div className="progress-fill" style={{
                    width: `${r.percentage}%`,
                    background: r.passed ? 'var(--success)' : 'var(--danger)',
                  }} />
                </div>
              </div>

              <div style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                {r.passed
                  ? <CheckCircle size={24} style={{ color: 'var(--success)' }} />
                  : <XCircle size={24} style={{ color: 'var(--danger)' }} />}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {(detail || detailLoading) && (
        <div className="modal-overlay" onClick={() => setDetail(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            {detailLoading ? (
              <div style={{ textAlign: 'center', padding: 48 }}><div className="spinner" /></div>
            ) : detail && (
              <>
                <div className="modal-header">
                  <h3 className="modal-title">Result Details</h3>
                  <button className="modal-close" onClick={() => setDetail(null)}>✕</button>
                </div>

                {/* Result Hero */}
                <div className="result-hero" style={{ padding: 32, marginBottom: 24 }}>
                  <div className="score-circle" style={{
                    borderColor: detail.passed ? 'var(--success)' : 'var(--danger)',
                    background: detail.passed ? 'var(--success-bg)' : 'var(--danger-bg)',
                  }}>
                    <span className="score-pct" style={{ background: detail.passed ? 'var(--gradient-success)' : 'none', color: detail.passed ? 'transparent' : 'var(--danger)', WebkitBackgroundClip: detail.passed ? 'text' : 'unset', backgroundClip: detail.passed ? 'text' : 'unset' }}>
                      {detail.percentage}%
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 8 }}>{detail.testId?.name}</h2>
                  <div style={{ display: 'flex', gap: 24, justifyContent: 'center', flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <span>Score: <strong>{detail.score}/{detail.totalQuestions}</strong></span>
                    <span>Time: <strong>{Math.floor(detail.timeTaken / 60)}m {detail.timeTaken % 60}s</strong></span>
                    <span>Date: <strong>{new Date(detail.createdAt).toLocaleDateString()}</strong></span>
                  </div>
                  <span className={`badge ${detail.passed ? 'badge-success' : 'badge-danger'}`} style={{ marginTop: 16, fontSize: '0.9rem', padding: '6px 20px' }}>
                    {detail.passed ? '✅ Passed' : '❌ Failed'}
                  </span>
                </div>

                {/* Question Breakdown */}
                <h4 style={{ marginBottom: 12, fontWeight: 700 }}>Question Breakdown</h4>
                <div style={{ maxHeight: 340, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {detail.breakdown?.map((b, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'flex-start', gap: 14, padding: '12px 16px',
                      background: b.isCorrect ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)',
                      borderRadius: 'var(--radius-md)',
                      border: `1px solid ${b.isCorrect ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)'}`,
                    }}>
                      <span style={{ width: 22, height: 22, borderRadius: '50%', background: b.isCorrect ? 'var(--success)' : 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.72rem', fontWeight: 700, flexShrink: 0, marginTop: 1 }}>
                        {b.isCorrect ? '✓' : '✗'}
                      </span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                          Q{i + 1}. {detail.testId?.questions?.[i]?.text || `Question ${i + 1}`}
                        </div>
                        {!b.isCorrect && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            Your answer: <span style={{ color: 'var(--danger)', fontWeight: 700 }}>{b.givenAnswer || 'Skipped'}</span>
                            {' · '}
                            Correct: <span style={{ color: 'var(--success)', fontWeight: 700 }}>{b.correctAnswer}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="modal-footer">
                  <button className="btn btn-ghost" onClick={() => setDetail(null)}>Close</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
