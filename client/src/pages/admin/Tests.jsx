import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Users, BookOpen, ClipboardList, X, Check, Info } from 'lucide-react';
import Layout from '../../components/Layout/Layout';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const emptyTest = { name: '', date: '', time: '', duration: 60, totalCapacity: 100, centerId: '', proctorId: '', isPublished: false };
const emptyQ = { text: '', optionA: '', optionB: '', optionC: '', optionD: '' };

export default function AdminTests() {
  const [tests, setTests] = useState([]);
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | 'edit' | 'roster' | 'questions'
  const [form, setForm] = useState(emptyTest);
  const [editId, setEditId] = useState(null);
  const [roster, setRoster] = useState([]);
  const [questions, setQuestions] = useState([{ ...emptyQ }]);
  const [answerKey, setAnswerKey] = useState(['']);
  const [saving, setSaving] = useState(false);
  const [qTestId, setQTestId] = useState(null);

  const fetchAll = async () => {
    try {
      const [t, c] = await Promise.all([api.get('/tests'), api.get('/centers')]);
      setTests(t.data);
      setCenters(c.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const openCreate = () => { setForm(emptyTest); setEditId(null); setModal('create'); };
  const openEdit = (t) => { setForm({ name: t.name, date: t.date, time: t.time, duration: t.duration, totalCapacity: t.totalCapacity, centerId: t.centerId?._id || '', proctorId: t.proctorId?._id || '', isPublished: t.isPublished }); setEditId(t._id); setModal('edit'); };

  const openRoster = async (t) => {
    setModal('roster');
    try { const { data } = await api.get(`/tests/${t._id}/roster`); setRoster(data); }
    catch { toast.error('Failed to load roster'); }
  };

  const openQuestions = async (t) => {
    setQTestId(t._id);
    try {
      const { data } = await api.get(`/tests/${t._id}`);
      setQuestions(data.questions.length ? data.questions : [{ ...emptyQ }]);
      setAnswerKey(data.answerKey.length ? data.answerKey : ['']);
    } catch { setQuestions([{ ...emptyQ }]); setAnswerKey(['']); }
    setModal('questions');
  };

  const handleForm = (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: val });
  };

  const saveTest = async () => {
    if (!form.name || !form.date || !form.time || !form.centerId) { toast.error('Fill all required fields'); return; }
    setSaving(true);
    try {
      if (editId) { await api.put(`/tests/${editId}`, form); toast.success('Test updated!'); }
      else { await api.post('/tests', form); toast.success('Test created!'); }
      setModal(null);
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Error saving test'); }
    finally { setSaving(false); }
  };

  const deleteTest = async (id) => {
    if (!confirm('Delete this test and all registrations?')) return;
    try { await api.delete(`/tests/${id}`); toast.success('Test deleted'); fetchAll(); }
    catch { toast.error('Failed'); }
  };

  const saveQuestions = async () => {
    const validQ = questions.filter(q => q.text.trim());
    if (validQ.length === 0) { toast.error('Add at least one question'); return; }
    const validKey = answerKey.slice(0, validQ.length);
    setSaving(true);
    try {
      await api.post(`/tests/${qTestId}/questions`, { questions: validQ, answerKey: validKey });
      toast.success('Questions saved!');
      setModal(null);
      fetchAll();
    } catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const addQuestion = () => { setQuestions([...questions, { ...emptyQ }]); setAnswerKey([...answerKey, '']); };
  const removeQuestion = (i) => { const q = [...questions]; const a = [...answerKey]; q.splice(i, 1); a.splice(i, 1); setQuestions(q); setAnswerKey(a); };
  const updateQ = (i, field, val) => { const q = [...questions]; q[i][field] = val; setQuestions(q); };
  const updateAK = (i, val) => { const a = [...answerKey]; a[i] = val; setAnswerKey(a); };

  const capPct = (t) => (t.registeredCount / t.totalCapacity) * 100;

  return (
    <Layout title="Test Management">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tests</h1>
          <p className="page-subtitle">{tests.length} test{tests.length !== 1 ? 's' : ''} configured</p>
        </div>
        <button id="create-test-btn" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Create Test
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 64 }}><div className="spinner" /></div>
      ) : tests.length === 0 ? (
        <div className="empty-state card">
          <ClipboardList size={48} className="empty-icon" />
          <div className="empty-title">No tests yet</div>
          <div className="empty-text">Create your first test to get started.</div>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={openCreate}><Plus size={15} /> Create Test</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {tests.map((t) => {
            const pct = capPct(t);
            return (
              <div key={t._id} className="card" style={{ display: 'flex', alignItems: 'flex-start', gap: 20 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 'var(--radius-md)', flexShrink: 0,
                  background: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <ClipboardList size={22} style={{ color: 'var(--accent-light)' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                    <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>{t.name}</h3>
                    <span className={`badge ${t.isPublished ? 'badge-success' : 'badge-gray'}`}>
                      {t.isPublished ? 'Published' : 'Draft'}
                    </span>
                    {t.questions?.length > 0 && <span className="badge badge-info">{t.questions.length} Qs</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                    <span>📅 {t.date} at {t.time}</span>
                    <span>⏱ {t.duration} min</span>
                    <span>🏫 {t.centerId?.name || '—'}</span>
                    {t.proctorId && <span>👤 {t.proctorId.name}</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, maxWidth: 200 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                        <span>Capacity</span>
                        <span style={{ color: pct >= 100 ? 'var(--danger)' : pct >= 80 ? 'var(--warning)' : 'var(--text-muted)' }}>
                          {t.registeredCount}/{t.totalCapacity}
                        </span>
                      </div>
                      <div className="capacity-bar">
                        <div className={`capacity-fill ${pct >= 100 ? 'danger' : pct >= 80 ? 'warning' : ''}`} style={{ width: `${Math.min(100, pct)}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => openRoster(t)} title="View Roster">
                    <Users size={14} /> Roster
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => openQuestions(t)} title="Edit Questions">
                    <BookOpen size={14} /> Questions
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => openEdit(t)}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteTest(t._id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {(modal === 'create' || modal === 'edit') && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{modal === 'create' ? 'Create New Test' : 'Edit Test'}</h3>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Test Name *</label>
              <input name="name" className="form-input" placeholder="e.g. Mathematics Final 2025" value={form.name} onChange={handleForm} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Date *</label>
                <input name="date" type="date" className="form-input" value={form.date} onChange={handleForm} />
              </div>
              <div className="form-group">
                <label className="form-label">Time *</label>
                <input name="time" type="time" className="form-input" value={form.time} onChange={handleForm} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Duration (minutes) *</label>
                <input name="duration" type="number" className="form-input" value={form.duration} onChange={handleForm} min={5} />
              </div>
              <div className="form-group">
                <label className="form-label">Total Capacity *</label>
                <input name="totalCapacity" type="number" className="form-input" value={form.totalCapacity} onChange={handleForm} min={1} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Test Center *</label>
              <select name="centerId" className="form-select" value={form.centerId} onChange={handleForm}>
                <option value="">— Select Center —</option>
                {centers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <input id="published-check" name="isPublished" type="checkbox" checked={form.isPublished} onChange={handleForm} style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} />
              <label htmlFor="published-check" className="form-label" style={{ margin: 0, cursor: 'pointer' }}>Publish test (make visible to students)</label>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button id="save-test-btn" className="btn btn-primary" onClick={saveTest} disabled={saving}>
                {saving ? <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <Check size={15} />}
                {modal === 'create' ? 'Create Test' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Roster Modal */}
      {modal === 'roster' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Registered Students</h3>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            {roster.length === 0 ? (
              <div className="empty-state">
                <Users size={32} className="empty-icon" />
                <div className="empty-title">No registrations yet</div>
              </div>
            ) : (
              <table>
                <thead>
                  <tr><th>#</th><th>Name</th><th>Roll No</th><th>CNIC</th><th>City</th><th>Mobile</th></tr>
                </thead>
                <tbody>
                  {roster.map((r, i) => (
                    <tr key={r._id}>
                      <td>{i + 1}</td>
                      <td className="td-primary">{r.studentId?.name}</td>
                      <td><span className="badge badge-purple">{r.studentId?.rollNumber}</span></td>
                      <td>{r.studentId?.cnic || '—'}</td>
                      <td>{r.studentId?.city || '—'}</td>
                      <td>{r.studentId?.mobile || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Questions Modal */}
      {modal === 'questions' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 860 }}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Questions & Answer Key</h3>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div style={{ maxHeight: '60vh', overflowY: 'auto', paddingRight: 4 }}>
              {questions.map((q, i) => (
                <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20, marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                    <span style={{ fontWeight: 700, color: 'var(--accent-light)', fontSize: '0.85rem' }}>Question {i + 1}</span>
                    {questions.length > 1 && (
                      <button className="btn btn-icon btn-danger" onClick={() => removeQuestion(i)}><X size={14} /></button>
                    )}
                  </div>
                  <input className="form-input" placeholder="Question text" value={q.text} onChange={(e) => updateQ(i, 'text', e.target.value)} style={{ marginBottom: 10 }} />
                  <div className="form-row">
                    {['A', 'B', 'C', 'D'].map((opt) => (
                      <input key={opt} className="form-input" placeholder={`Option ${opt}`}
                        value={q[`option${opt}`]} onChange={(e) => updateQ(i, `option${opt}`, e.target.value)} />
                    ))}
                  </div>
                  <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Correct Answer:</span>
                    {['A', 'B', 'C', 'D'].map((opt) => (
                      <button key={opt} type="button"
                        className={`btn btn-sm ${answerKey[i] === opt ? 'btn-success' : 'btn-ghost'}`}
                        onClick={() => updateAK(i, opt)}>
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button className="btn btn-ghost" onClick={addQuestion} style={{ marginTop: 8 }}>
              <Plus size={15} /> Add Question
            </button>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveQuestions} disabled={saving}>
                {saving ? <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <Check size={15} />}
                Save Questions
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
