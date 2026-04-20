import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Clock, MapPin, CheckCircle, AlertCircle, Calendar } from 'lucide-react';
import Layout from '../../components/Layout/Layout';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tests, setTests] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/tests'),
      api.get('/student/registrations'),
      api.get('/results/me'),
    ]).then(([t, r, res]) => {
      setTests(t.data);
      setRegistrations(r.data);
      setResults(res.data);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const registeredTestIds = new Set(registrations.map((r) => r.testId?._id));
  const completedTestIds = new Set(results.map((r) => r.testId?._id || r.testId));

  const register = async (testId) => {
    setRegistering(testId);
    try {
      await api.post(`/tests/${testId}/register`);
      toast.success('Registered successfully!');
      const [r] = await Promise.all([api.get('/student/registrations')]);
      setRegistrations(r.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setRegistering(null);
    }
  };

  const unregister = async (testId) => {
    if (!confirm('Unregister from this test?')) return;
    setRegistering(testId);
    try {
      await api.delete(`/tests/${testId}/register`);
      toast.success('Unregistered');
      const [r] = await Promise.all([api.get('/student/registrations')]);
      setRegistrations(r.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setRegistering(null);
    }
  };

  const availableTests = tests.filter((t) => t.isPublished && !completedTestIds.has(t._id));
  const myTests = registrations.filter((r) => r.testId);

  return (
    <Layout title="Student Dashboard">
      {/* Welcome Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(59,130,246,0.08))',
        border: '1px solid rgba(124,58,237,0.2)',
        borderRadius: 'var(--radius-xl)',
        padding: '28px 32px',
        marginBottom: 32,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16,
      }}>
        <div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: '1.5rem', fontWeight: 800, marginBottom: 4 }}>
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {user?.city && `📍 ${user.city} · `}Roll No: <strong style={{ color: 'var(--accent-light)' }}>{user?.rollNumber}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {[
            { label: 'Registered', value: myTests.length, color: 'var(--accent-light)' },
            { label: 'Completed', value: results.length, color: 'var(--success)' },
            { label: 'Passed', value: results.filter(r => r.passed).length, color: 'var(--warning)' },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ textAlign: 'center', padding: '12px 20px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color, fontFamily: 'Outfit' }}>{value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 200 }}><div className="spinner" /></div>
      ) : (
        <>
          {/* My Registered Tests */}
          <div style={{ marginBottom: 40 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>
              My Registered Tests <span className="badge badge-purple" style={{ marginLeft: 8 }}>{myTests.length}</span>
            </h2>
            {myTests.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                <ClipboardList size={32} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                <p>You haven't registered for any tests yet.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                {myTests.map(({ testId: t }) => {
                  if (!t) return null;
                  const done = completedTestIds.has(t._id);
                  const result = results.find(r => (r.testId?._id || r.testId) === t._id);
                  return (
                    <div key={t._id} className="card card-gradient" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <h3 style={{ fontWeight: 700, fontSize: '0.95rem', flex: 1 }}>{t.name}</h3>
                        {done
                          ? <span className={`badge ${result?.passed ? 'badge-success' : 'badge-danger'}`}>{result?.passed ? 'Passed' : 'Failed'}</span>
                          : <span className="badge badge-info">Registered</span>}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        <span><Calendar size={13} style={{ display: 'inline', marginRight: 6 }} />{t.date} at {t.time}</span>
                        <span><Clock size={13} style={{ display: 'inline', marginRight: 6 }} />{t.duration} minutes</span>
                        <span><MapPin size={13} style={{ display: 'inline', marginRight: 6 }} />{t.centerId?.name || '—'}</span>
                      </div>
                      {done ? (
                        <div style={{ background: 'var(--success-bg)', borderRadius: 'var(--radius-md)', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <CheckCircle size={15} style={{ color: 'var(--success)' }} />
                          <span style={{ fontSize: '0.85rem', color: 'var(--success)' }}>
                            Score: {result?.score}/{result?.totalQuestions} ({result?.percentage}%)
                          </span>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                          {t.isPublished && t.questions?.length > 0 ? (
                            <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => navigate(`/student/exam/${t._id}`)}>
                              Start Exam →
                            </button>
                          ) : (
                            <div style={{ padding: '8px 12px', background: 'var(--warning-bg)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 'var(--radius-md)', fontSize: '0.78rem', color: 'var(--warning)', flex: 1, textAlign: 'center' }}>
                              <AlertCircle size={12} style={{ display: 'inline', marginRight: 4 }} />
                              Paper not released yet
                            </div>
                          )}
                          <button className="btn btn-ghost btn-sm" onClick={() => unregister(t._id)} disabled={registering === t._id}>
                            Unregister
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Available Tests */}
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>
              Available Tests <span className="badge badge-gray" style={{ marginLeft: 8 }}>{availableTests.length}</span>
            </h2>
            {availableTests.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                <ClipboardList size={32} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                <p>No new tests available right now.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Test Name</th>
                      <th>Date & Time</th>
                      <th>Duration</th>
                      <th>Center</th>
                      <th>Capacity</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availableTests.map((t) => {
                      const pct = (t.registeredCount / t.totalCapacity) * 100;
                      const full = pct >= 100;
                      const isReg = registeredTestIds.has(t._id);
                      return (
                        <tr key={t._id}>
                          <td className="td-primary">{t.name}</td>
                          <td style={{ fontSize: '0.82rem' }}>{t.date} · {t.time}</td>
                          <td>{t.duration} min</td>
                          <td style={{ fontSize: '0.82rem' }}>{t.centerId?.name || '—'}</td>
                          <td>
                            <div>
                              <div style={{ fontSize: '0.75rem', color: full ? 'var(--danger)' : 'var(--text-muted)', marginBottom: 4 }}>
                                {t.registeredCount}/{t.totalCapacity}
                                {full && ' — Full'}
                              </div>
                              <div className="capacity-bar" style={{ width: 80 }}>
                                <div className={`capacity-fill ${full ? 'danger' : pct >= 80 ? 'warning' : ''}`} style={{ width: `${Math.min(100, pct)}%` }} />
                              </div>
                            </div>
                          </td>
                          <td>
                            {isReg ? (
                              <span className="badge badge-success">Registered</span>
                            ) : (
                              <button
                                className="btn btn-primary btn-sm"
                                disabled={full || registering === t._id}
                                onClick={() => register(t._id)}
                              >
                                {registering === t._id ? <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : null}
                                {full ? 'Full' : 'Register'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </Layout>
  );
}
