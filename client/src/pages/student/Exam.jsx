import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertTriangle, ChevronLeft, ChevronRight, Send, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function StudentExam() {
  const { testId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState([]);
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [lockdown, setLockdown] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [violations, setViolations] = useState(0);
  const startTime = useRef(Date.now());
  const timerRef = useRef(null);

  // Load exam
  useEffect(() => {
    api.get(`/exam/${testId}`)
      .then(({ data }) => {
        setTest(data);
        setAnswers(new Array(data.questions.length).fill(''));
        setTimeLeft(data.duration * 60);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load exam'))
      .finally(() => setLoading(false));
  }, [testId]);

  // Countdown timer
  useEffect(() => {
    if (!test || submitted) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          handleSubmit(true);
          return 0;
        }
        return t - 1;
      });
      setElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [test, submitted]);

  // Lockdown — tab visibility
  const handleVisibilityChange = useCallback(() => {
    if (document.visibilityState === 'hidden' && !submitted) {
      setViolations((v) => v + 1);
      setLockdown(true);
    }
  }, [submitted]);

  // Lockdown — keyboard shortcuts
  const handleKeyDown = useCallback((e) => {
    if (submitted) return;
    const blocked = (
      e.altKey ||
      e.metaKey ||
      (e.ctrlKey && ['t', 'n', 'w', 'Tab'].includes(e.key))
    );
    if (blocked) {
      e.preventDefault();
      setViolations((v) => v + 1);
      setLockdown(true);
    }
  }, [submitted]);

  useEffect(() => {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleVisibilityChange, handleKeyDown]);

  const handleSubmit = async (auto = false) => {
    if (submitting || submitted) return;
    if (!auto && !confirm('Submit your exam? You cannot change answers after submission.')) return;
    setSubmitting(true);
    clearInterval(timerRef.current);
    const timeTaken = Math.floor((Date.now() - startTime.current) / 1000);
    try {
      const { data } = await api.post(`/exam/${testId}/submit`, { answers, timeTaken });
      setSubmitted(true);
      toast.success(auto ? 'Time up! Exam auto-submitted.' : 'Exam submitted!');
      navigate(`/student/results`, { state: { resultId: data.result._id, fresh: true } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
      setSubmitting(false);
    }
  };

  const selectAnswer = (opt) => {
    const updated = [...answers];
    updated[current] = opt;
    setAnswers(updated);
  };

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const safe = timeLeft > test?.duration * 60 * 0.5;
  const answered = answers.filter(Boolean).length;

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner" />
      <p className="loading-text">Loading exam…</p>
    </div>
  );

  if (error) return (
    <div className="loading-screen">
      <AlertTriangle size={48} style={{ color: 'var(--danger)', marginBottom: 16 }} />
      <h2 style={{ marginBottom: 8 }}>Cannot Load Exam</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>{error}</p>
      <button className="btn btn-primary" onClick={() => navigate('/student')}>← Back to Dashboard</button>
    </div>
  );

  const q = test?.questions?.[current];

  return (
    <div className="exam-layout">
      {/* Lockdown Overlay */}
      {lockdown && (
        <div className="lockdown-overlay">
          <Shield size={64} className="lockdown-icon" />
          <h2 className="lockdown-title">⚠ Lockdown Violation</h2>
          <p className="lockdown-text">
            You switched tabs or used a blocked keyboard shortcut. This action has been recorded.
            <br /><strong>Violations: {violations}</strong>
          </p>
          <div className="exam-timer" style={{ fontSize: '2rem', padding: '12px 32px' }}>{fmt(timeLeft)}</div>
          <button className="btn btn-danger btn-lg" style={{ marginTop: 8 }} onClick={() => setLockdown(false)}>
            Resume Exam
          </button>
          <button className="btn btn-ghost" onClick={() => handleSubmit(false)}>
            Submit Now
          </button>
        </div>
      )}

      {/* Header */}
      <div className="exam-header">
        <div>
          <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1rem' }}>{test?.name}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
            {user?.name} · {user?.rollNumber} · Q {current + 1} of {test?.questions?.length}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <div style={{ fontWeight: 700, color: answered === test?.questions?.length ? 'var(--success)' : 'var(--text-primary)' }}>
              {answered}/{test?.questions?.length}
            </div>
            Answered
          </div>
          <div className={`exam-timer ${safe ? 'safe' : ''}`}>{fmt(timeLeft)}</div>
          <button
            id="submit-exam-btn"
            className="btn btn-danger"
            onClick={() => handleSubmit(false)}
            disabled={submitting}
          >
            {submitting
              ? <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
              : <Send size={15} />}
            {submitting ? 'Submitting…' : 'Submit Exam'}
          </button>
        </div>
      </div>

      <div className="exam-body">
        {/* Question Navigator Sidebar */}
        <div className="exam-sidebar">
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
              Questions
            </div>
            <div className="question-grid">
              {test?.questions?.map((_, i) => (
                <button
                  key={i}
                  className={`q-btn ${answers[i] ? 'answered' : ''} ${i === current ? 'current' : ''}`}
                  onClick={() => setCurrent(i)}
                  title={`Q${i + 1}${answers[i] ? ` — ${answers[i]}` : ''}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 24, padding: '14px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <div style={{ width: 14, height: 14, borderRadius: 3, background: 'var(--accent-glow)', border: '1px solid var(--accent)', flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Answered ({answered})</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ width: 14, height: 14, borderRadius: 3, background: 'var(--bg-card)', border: '1px solid var(--border)', flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Unanswered ({test?.questions?.length - answered})</span>
            </div>
          </div>

          {violations > 0 && (
            <div style={{ marginTop: 16, padding: 12, background: 'var(--danger-bg)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--danger)', fontWeight: 700 }}>
                ⚠ {violations} violation{violations > 1 ? 's' : ''} recorded
              </div>
            </div>
          )}
        </div>

        {/* Main Question Area */}
        <div className="exam-main">
          {q && (
            <div className="question-card">
              <div className="question-number">Question {current + 1} of {test?.questions?.length}</div>
              <div className="question-text">{q.text}</div>
              <div className="options-list">
                {['A', 'B', 'C', 'D'].map((opt) => (
                  <div
                    key={opt}
                    className={`option-item ${answers[current] === opt ? 'selected' : ''}`}
                    onClick={() => selectAnswer(opt)}
                  >
                    <div className="option-letter">{opt}</div>
                    <div className="option-text">{q[`option${opt}`]}</div>
                  </div>
                ))}
              </div>

              {/* Navigation */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
                <button
                  className="btn btn-ghost"
                  onClick={() => setCurrent(Math.max(0, current - 1))}
                  disabled={current === 0}
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <div style={{ display: 'flex', gap: 6 }}>
                  {answers[current] && (
                    <button className="btn btn-ghost btn-sm" onClick={() => selectAnswer('')}>
                      Clear
                    </button>
                  )}
                </div>
                {current < test?.questions?.length - 1 ? (
                  <button
                    className="btn btn-primary"
                    onClick={() => setCurrent(current + 1)}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                ) : (
                  <button
                    id="final-submit-btn"
                    className="btn btn-success"
                    onClick={() => handleSubmit(false)}
                    disabled={submitting}
                  >
                    <Send size={15} /> Final Submit
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
