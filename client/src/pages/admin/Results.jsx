import { useEffect, useState } from 'react';
import { Download, BarChart3, Search, Eye, X } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import Layout from '../../components/Layout/Layout';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function AdminResults() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    api.get('/results')
      .then(({ data }) => setResults(data))
      .catch(() => toast.error('Failed to load results'))
      .finally(() => setLoading(false));
  }, []);

  const exportCSV = async () => {
    try {
      const res = await api.get('/results/export', { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url; a.download = 'testhub_results.csv'; a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV exported!');
    } catch { toast.error('Export failed'); }
  };

  const openDetail = async (r) => {
    try {
      const { data } = await api.get(`/results/${r._id}`);
      setDetail(data);
    } catch { toast.error('Failed to load details'); }
  };

  const filtered = results.filter((r) => {
    const q = search.toLowerCase();
    const matchSearch = (r.studentId?.name || '').toLowerCase().includes(q) ||
      (r.studentId?.rollNumber || '').toLowerCase().includes(q) ||
      (r.testId?.name || '').toLowerCase().includes(q);
    const matchFilter = filter === 'all' || (filter === 'pass' && r.passed) || (filter === 'fail' && !r.passed);
    return matchSearch && matchFilter;
  });

  // Chart: top 8 tests by avg score
  const testMap = {};
  results.forEach((r) => {
    const name = r.testId?.name || 'Unknown';
    if (!testMap[name]) testMap[name] = { total: 0, count: 0 };
    testMap[name].total += r.percentage;
    testMap[name].count++;
  });
  const chartData = Object.entries(testMap)
    .map(([name, v]) => ({ name: name.length > 14 ? name.slice(0, 14) + '…' : name, avg: Math.round(v.total / v.count) }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 8);

  const passCount = results.filter(r => r.passed).length;
  const avgScore = results.length ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length) : 0;

  return (
    <Layout title="Results & Analytics">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Results</h1>
          <p className="page-subtitle">{results.length} submissions · {passCount} passed · Avg {avgScore}%</p>
        </div>
        <button id="export-csv-btn" className="btn btn-secondary" onClick={exportCSV}>
          <Download size={15} /> Export CSV
        </button>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="card" style={{ marginBottom: 32 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 20 }}>Average Score by Test</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f0f4ff', fontSize: 12 }}
                formatter={(v) => [`${v}%`, 'Avg Score']}
              />
              <Bar dataKey="avg" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="table-wrapper">
        <div className="table-header">
          <div style={{ display: 'flex', gap: 8 }}>
            {['all', 'pass', 'fail'].map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`}
                style={{ textTransform: 'capitalize' }}>
                {f}
              </button>
            ))}
          </div>
          <div className="search-wrapper">
            <Search className="search-icon" />
            <input className="search-input" placeholder="Search student, test…"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <BarChart3 size={40} className="empty-icon" />
            <div className="empty-title">No results found</div>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll No</th>
                <th>Test</th>
                <th>Score</th>
                <th>%</th>
                <th>Status</th>
                <th>Time</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r._id}>
                  <td className="td-primary">{r.studentId?.name}</td>
                  <td><span className="badge badge-gray">{r.studentId?.rollNumber}</span></td>
                  <td>{r.testId?.name}</td>
                  <td>{r.score}/{r.totalQuestions}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 50 }}>
                        <div className="progress-bar" style={{ height: 4 }}>
                          <div className="progress-fill" style={{ width: `${r.percentage}%`, background: r.passed ? 'var(--success)' : 'var(--danger)' }} />
                        </div>
                      </div>
                      <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{r.percentage}%</span>
                    </div>
                  </td>
                  <td><span className={`badge ${r.passed ? 'badge-success' : 'badge-danger'}`}>{r.passed ? 'Pass' : 'Fail'}</span></td>
                  <td style={{ fontSize: '0.8rem' }}>{Math.floor(r.timeTaken / 60)}m {r.timeTaken % 60}s</td>
                  <td style={{ fontSize: '0.8rem' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-icon btn-ghost" onClick={() => openDetail(r)} title="View Details"><Eye size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail Modal */}
      {detail && (
        <div className="modal-overlay" onClick={() => setDetail(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Result Details</h3>
              <button className="modal-close" onClick={() => setDetail(null)}>✕</button>
            </div>
            {/* Summary */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
              {[
                ['Student', detail.studentId?.name],
                ['Roll No', detail.studentId?.rollNumber],
                ['CNIC', detail.studentId?.cnic],
                ['Test', detail.testId?.name],
                ['Score', `${detail.score}/${detail.totalQuestions}`],
                ['Percentage', `${detail.percentage}%`],
                ['Status', detail.passed ? '✅ Pass' : '❌ Fail'],
                ['Time Taken', `${Math.floor(detail.timeTaken / 60)}m ${detail.timeTaken % 60}s`],
              ].map(([k, v]) => (
                <div key={k} style={{ padding: '10px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>{k}</div>
                  <div style={{ fontWeight: 600 }}>{v || '—'}</div>
                </div>
              ))}
            </div>
            {/* Question breakdown */}
            <h4 style={{ marginBottom: 12, fontWeight: 700 }}>Question Breakdown</h4>
            <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {detail.breakdown?.map((b, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
                  background: b.isCorrect ? 'var(--success-bg)' : 'var(--danger-bg)',
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${b.isCorrect ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
                }}>
                  <span style={{ width: 24, textAlign: 'center', fontWeight: 700, color: b.isCorrect ? 'var(--success)' : 'var(--danger)' }}>
                    {b.isCorrect ? '✓' : '✗'}
                  </span>
                  <span style={{ flex: 1, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Q{i + 1}: {detail.testId?.questions?.[i]?.text?.slice(0, 60) || `Question ${i + 1}`}
                  </span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Given: <strong>{b.givenAnswer || '—'}</strong> · Correct: <strong style={{ color: 'var(--success)' }}>{b.correctAnswer}</strong>
                  </span>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDetail(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
