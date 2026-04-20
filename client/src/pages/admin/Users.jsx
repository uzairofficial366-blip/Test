import { useEffect, useState } from 'react';
import { UserCheck, UserX, Trash2, Search, Users, Eye } from 'lucide-react';
import Layout from '../../components/Layout/Layout';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | pending | approved
  const [selected, setSelected] = useState(null);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users');
      setUsers(data);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const approve = async (id) => {
    try {
      await api.patch(`/users/${id}/approve`);
      toast.success('Student approved!');
      fetchUsers();
    } catch { toast.error('Failed to approve'); }
  };

  const reject = async (id) => {
    try {
      await api.patch(`/users/${id}/reject`);
      toast.success('Student unapproved');
      fetchUsers();
    } catch { toast.error('Failed'); }
  };

  const deleteUser = async (id) => {
    if (!confirm('Delete this student permanently?')) return;
    try {
      await api.delete(`/users/${id}`);
      toast.success('User deleted');
      fetchUsers();
    } catch { toast.error('Failed to delete'); }
  };

  const filtered = users.filter((u) => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.cnic || '').includes(search) ||
      (u.rollNumber || '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || (filter === 'pending' && !u.approved) || (filter === 'approved' && u.approved);
    return matchSearch && matchFilter;
  });

  const pending = users.filter((u) => !u.approved).length;

  return (
    <Layout title="Student Management">
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">{users.length} total · {pending} pending approval</p>
        </div>
      </div>

      <div className="table-wrapper">
        <div className="table-header">
          <div style={{ display: 'flex', gap: 8 }}>
            {['all', 'pending', 'approved'].map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`}
                style={{ textTransform: 'capitalize' }}>
                {f} {f === 'pending' && pending > 0 && <span className="badge badge-warning" style={{ marginLeft: 4 }}>{pending}</span>}
              </button>
            ))}
          </div>
          <div className="search-wrapper">
            <Search className="search-icon" />
            <input className="search-input" placeholder="Search by name, email, CNIC…"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Users size={40} className="empty-icon" />
            <div className="empty-title">No students found</div>
            <div className="empty-text">Try adjusting your search or filter.</div>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll No</th>
                <th>CNIC</th>
                <th>City</th>
                <th>Mobile</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="user-avatar" style={{ width: 32, height: 32, fontSize: '0.75rem' }}>
                        {u.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                      </div>
                      <div>
                        <div className="td-primary">{u.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="badge badge-purple">{u.rollNumber || '—'}</span></td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>{u.cnic || '—'}</td>
                  <td>{u.city || '—'}</td>
                  <td>{u.mobile || '—'}</td>
                  <td>
                    <span className={`badge ${u.approved ? 'badge-success' : 'badge-warning'}`}>
                      {u.approved ? 'Approved' : 'Pending'}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.8rem' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-icon btn-ghost" title="View Details" onClick={() => setSelected(u)}>
                        <Eye size={15} />
                      </button>
                      {!u.approved ? (
                        <button className="btn btn-icon" title="Approve"
                          style={{ background: 'var(--success-bg)', color: 'var(--success)', border: '1px solid rgba(16,185,129,0.3)' }}
                          onClick={() => approve(u._id)}>
                          <UserCheck size={15} />
                        </button>
                      ) : (
                        <button className="btn btn-icon" title="Revoke Approval"
                          style={{ background: 'var(--warning-bg)', color: 'var(--warning)', border: '1px solid rgba(245,158,11,0.3)' }}
                          onClick={() => reject(u._id)}>
                          <UserX size={15} />
                        </button>
                      )}
                      <button className="btn btn-icon btn-danger" title="Delete" onClick={() => deleteUser(u._id)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Student Profile</h3>
              <button className="modal-close" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 20, background: 'var(--bg-card)', borderRadius: 'var(--radius-md)' }}>
                <div className="user-avatar" style={{ width: 56, height: 56, fontSize: '1.1rem' }}>
                  {selected.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{selected.name}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{selected.email}</div>
                  <span className="badge badge-purple" style={{ marginTop: 6 }}>{selected.rollNumber}</span>
                </div>
              </div>
              {[
                ['Father\'s Name', selected.fathersName],
                ['CNIC', selected.cnic],
                ['Mobile', selected.mobile],
                ['City', selected.city],
                ['Registered', new Date(selected.createdAt).toLocaleString()],
              ].map(([k, v]) => v && (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{k}</span>
                  <span style={{ fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
              {!selected.approved && (
                <button className="btn btn-success" onClick={() => { approve(selected._id); setSelected(null); }}>
                  <UserCheck size={15} /> Approve
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
