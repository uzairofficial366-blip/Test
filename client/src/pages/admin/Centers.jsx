import { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, Building2, Check } from 'lucide-react';
import Layout from '../../components/Layout/Layout';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const emptyForm = { name: '', address: '', contactEmail: '' };

export default function AdminCenters() {
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchCenters = async () => {
    try { const { data } = await api.get('/centers'); setCenters(data); }
    catch { toast.error('Failed to load centers'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCenters(); }, []);

  const openCreate = () => { setForm(emptyForm); setEditId(null); setModal('form'); };
  const openEdit = (c) => { setForm({ name: c.name, address: c.address, contactEmail: c.contactEmail }); setEditId(c._id); setModal('form'); };

  const save = async () => {
    if (!form.name || !form.address || !form.contactEmail) { toast.error('All fields required'); return; }
    setSaving(true);
    try {
      if (editId) { await api.put(`/centers/${editId}`, form); toast.success('Center updated!'); }
      else { await api.post('/centers', form); toast.success('Center created!'); }
      setModal(null);
      fetchCenters();
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
    finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!confirm('Delete this test center?')) return;
    try { await api.delete(`/centers/${id}`); toast.success('Center deleted'); fetchCenters(); }
    catch { toast.error('Failed'); }
  };

  return (
    <Layout title="Test Centers">
      <div className="page-header">
        <div>
          <h1 className="page-title">Test Centers</h1>
          <p className="page-subtitle">{centers.length} center{centers.length !== 1 ? 's' : ''} registered</p>
        </div>
        <button id="create-center-btn" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add Center
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 64 }}><div className="spinner" /></div>
      ) : centers.length === 0 ? (
        <div className="empty-state card">
          <Building2 size={48} className="empty-icon" />
          <div className="empty-title">No test centers yet</div>
          <div className="empty-text">Add a test center to assign to exams.</div>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={openCreate}>
            <Plus size={15} /> Add Center
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {centers.map((c) => (
            <div key={c._id} className="card card-gradient" style={{ position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 'var(--radius-md)',
                  background: 'var(--info-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Building2 size={20} style={{ color: 'var(--info)' }} />
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-icon btn-ghost" onClick={() => openEdit(c)}><Pencil size={14} /></button>
                  <button className="btn btn-icon btn-danger" onClick={() => remove(c._id)}><Trash2 size={14} /></button>
                </div>
              </div>
              <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 6 }}>{c.name}</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 4 }}>📍 {c.address}</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16 }}>✉️ {c.contactEmail}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                <span className="badge badge-purple">{c.testCount} test{c.testCount !== 1 ? 's' : ''}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Added {new Date(c.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal === 'form' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editId ? 'Edit Center' : 'Add Test Center'}</h3>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Center Name *</label>
              <input className="form-input" placeholder="e.g. Karachi Exam Hall" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Full Address *</label>
              <textarea className="form-textarea" placeholder="Complete address with city" value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })} rows={3} />
            </div>
            <div className="form-group">
              <label className="form-label">Contact Email *</label>
              <input className="form-input" type="email" placeholder="center@example.com" value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <Check size={15} />}
                {editId ? 'Save Changes' : 'Add Center'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
