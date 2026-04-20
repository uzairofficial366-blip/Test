import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ClipboardList, Building2, BarChart3, TrendingUp, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Layout from '../../components/Layout/Layout';
import api from '../../api/axios';

const COLORS = ['#10b981', '#ef4444'];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/stats'),
      api.get('/results'),
    ]).then(([s, r]) => {
      setStats(s.data);
      setResults(r.data.slice(0, 30));
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Build area chart data from results (last 7 days)
  const chartData = (() => {
    const days = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      days[key] = { date: key, exams: 0, passed: 0 };
    }
    results.forEach((r) => {
      const key = new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (days[key]) {
        days[key].exams++;
        if (r.passed) days[key].passed++;
      }
    });
    return Object.values(days);
  })();

  const pieData = stats
    ? [{ name: 'Pass', value: Math.round((stats.passRate / 100) * stats.results) }, { name: 'Fail', value: stats.results - Math.round((stats.passRate / 100) * stats.results) }]
    : [];

  const statCards = stats ? [
    { label: 'Active Students', value: stats.users, icon: Users, color: 'purple' },
    { label: 'Total Tests', value: stats.tests, icon: ClipboardList, color: 'blue' },
    { label: 'Test Centers', value: stats.centers, icon: Building2, color: 'green' },
    { label: 'Exams Taken', value: stats.results, icon: BarChart3, color: 'amber' },
    { label: 'Pending Approvals', value: stats.pending, icon: Clock, color: 'red' },
    { label: 'Pass Rate', value: `${stats.passRate}%`, icon: TrendingUp, color: 'green' },
  ] : [];

  return (
    <Layout title="Dashboard">
      {loading ? (
        <div className="loading-screen" style={{ minHeight: 300 }}>
          <div className="spinner" />
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="stats-grid">
            {statCards.map(({ label, value, icon: Icon, color }) => (
              <div className="stat-card" key={label}>
                <div className={`stat-icon ${color}`}><Icon size={22} /></div>
                <div>
                  <div className="stat-value">{value}</div>
                  <div className="stat-label">{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Pending alert */}
          {stats?.pending > 0 && (
            <div style={{
              background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)',
              borderRadius: 'var(--radius-md)', padding: '14px 20px',
              display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32,
            }}>
              <AlertCircle size={18} style={{ color: 'var(--warning)', flexShrink: 0 }} />
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--warning)' }}>{stats.pending}</strong> student registration{stats.pending > 1 ? 's' : ''} awaiting approval.
              </span>
              <Link to="/admin/users" className="btn btn-sm" style={{ background: 'var(--warning)', color: '#000', marginLeft: 'auto' }}>
                Review
              </Link>
            </div>
          )}

          {/* Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 24, marginBottom: 32 }}>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Exam Activity (Last 7 Days)</h3>
                <span className="badge badge-purple">Live</span>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="exGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="passGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f0f4ff', fontSize: 12 }} />
                  <Area type="monotone" dataKey="exams" stroke="#7c3aed" fill="url(#exGrad)" name="Exams" strokeWidth={2} />
                  <Area type="monotone" dataKey="passed" stroke="#10b981" fill="url(#passGrad)" name="Passed" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 20 }}>Pass / Fail Rate</h3>
              {stats?.results > 0 ? (
                <>
                  <PieChart width={160} height={160}>
                    <Pie data={pieData} cx={80} cy={80} innerRadius={50} outerRadius={72} dataKey="value" strokeWidth={0}>
                      {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                    </Pie>
                  </PieChart>
                  <div style={{ display: 'flex', gap: 20, marginTop: 16 }}>
                    {pieData.map((d, i) => (
                      <div key={d.name} style={{ textAlign: 'center' }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[i], margin: '0 auto 4px' }} />
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.name}</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>{d.value}</div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No results yet</p>
              )}
            </div>
          </div>

          {/* Recent results */}
          <div className="table-wrapper">
            <div className="table-header">
              <h3 className="table-title">Recent Exam Results</h3>
              <Link to="/admin/results" className="btn btn-ghost btn-sm">View All →</Link>
            </div>
            {results.length === 0 ? (
              <div className="empty-state">
                <CheckCircle size={40} className="empty-icon" />
                <div className="empty-title">No results yet</div>
                <div className="empty-text">Results will appear here once students submit exams.</div>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No</th>
                    <th>Test</th>
                    <th>Score</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {results.slice(0, 8).map((r) => (
                    <tr key={r._id}>
                      <td className="td-primary">{r.studentId?.name}</td>
                      <td><span className="badge badge-gray">{r.studentId?.rollNumber}</span></td>
                      <td>{r.testId?.name}</td>
                      <td>{r.score}/{r.totalQuestions} <span style={{ color: 'var(--text-muted)' }}>({r.percentage}%)</span></td>
                      <td>
                        <span className={`badge ${r.passed ? 'badge-success' : 'badge-danger'}`}>
                          {r.passed ? 'Pass' : 'Fail'}
                        </span>
                      </td>
                      <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </Layout>
  );
}
