import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Phone, MapPin, CreditCard, UserCheck, Eye, EyeOff } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [form, setForm] = useState({
    name: '', fathersName: '', cnic: '', mobile: '',
    city: '', email: '', password: '', confirmPassword: '',
  });

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const nextStep = () => {
    if (step === 1) {
      if (!form.name || !form.email) { toast.error('Name and email are required'); return; }
      if (!form.password || form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
      if (form.password !== form.confirmPassword) { toast.error('Passwords do not match'); return; }
    }
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { confirmPassword, ...payload } = form;
      await api.post('/auth/register', payload);
      toast.success('Registration submitted! Await admin approval.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 20 }}>📝</div>
          <h1 style={{ fontFamily: 'Outfit', fontSize: '2rem', fontWeight: 800, marginBottom: 12 }}>
            Join TestHub
          </h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 340, lineHeight: 1.7 }}>
            Register as a student to access exams, track your results, and manage your test schedule.
          </p>
          {/* Steps indicator */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 48 }}>
            {[1, 2].map((s) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: '0.9rem',
                  background: s <= step ? 'var(--gradient-accent)' : 'var(--bg-card)',
                  border: s <= step ? 'none' : '1px solid var(--border)',
                  color: s <= step ? 'white' : 'var(--text-muted)',
                }}>
                  {s}
                </div>
                <span style={{ fontSize: '0.82rem', color: s <= step ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  {s === 1 ? 'Account Info' : 'Personal Details'}
                </span>
                {s < 2 && <div style={{ width: 40, height: 1, background: s < step ? 'var(--accent)' : 'var(--border)' }} />}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-right" style={{ width: 520 }}>
        <div className="auth-form-wrapper" style={{ maxWidth: 460 }}>
          <div className="auth-logo">TestHub</div>
          <h2 className="auth-heading">Create Account</h2>
          <p className="auth-subheading">Step {step} of 2 — {step === 1 ? 'Account credentials' : 'Personal information'}</p>

          <form onSubmit={step === 1 ? (e) => { e.preventDefault(); nextStep(); } : handleSubmit}>
            {step === 1 && (
              <>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <div className="input-group">
                    <User className="input-icon" />
                    <input id="reg-name" name="name" type="text" className="form-input"
                      placeholder="Muhammad Ali" value={form.name} onChange={handle} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <div className="input-group">
                    <Mail className="input-icon" />
                    <input id="reg-email" name="email" type="email" className="form-input"
                      placeholder="you@example.com" value={form.email} onChange={handle} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <div className="input-group" style={{ position: 'relative' }}>
                    <Lock className="input-icon" />
                    <input id="reg-password" name="password" type={showPwd ? 'text' : 'password'}
                      className="form-input" placeholder="Min. 6 characters"
                      value={form.password} onChange={handle} style={{ paddingRight: 44 }} />
                    <button type="button" onClick={() => setShowPwd(!showPwd)}
                      style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                      {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {/* Password strength */}
                  {form.password && (
                    <div style={{ marginTop: 8 }}>
                      <div className="progress-bar" style={{ height: 4 }}>
                        <div className="progress-fill" style={{
                          width: `${Math.min(100, (form.password.length / 12) * 100)}%`,
                          background: form.password.length < 6 ? 'var(--danger)' : form.password.length < 10 ? 'var(--warning)' : 'var(--success)',
                        }} />
                      </div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
                        {form.password.length < 6 ? 'Weak' : form.password.length < 10 ? 'Fair' : 'Strong'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Confirm Password *</label>
                  <div className="input-group">
                    <Lock className="input-icon" />
                    <input id="reg-confirm" name="confirmPassword" type="password"
                      className="form-input" placeholder="Re-enter password"
                      value={form.confirmPassword} onChange={handle} />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                  Continue →
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Father's Name</label>
                    <input name="fathersName" type="text" className="form-input"
                      placeholder="Father Name" value={form.fathersName} onChange={handle} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <div className="input-group">
                      <MapPin className="input-icon" />
                      <input name="city" type="text" className="form-input"
                        placeholder="Karachi" value={form.city} onChange={handle} />
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">CNIC</label>
                  <div className="input-group">
                    <CreditCard className="input-icon" />
                    <input name="cnic" type="text" className="form-input"
                      placeholder="42101-1234567-1" value={form.cnic} onChange={handle} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Mobile Number</label>
                  <div className="input-group">
                    <Phone className="input-icon" />
                    <input name="mobile" type="tel" className="form-input"
                      placeholder="03xx-1234567" value={form.mobile} onChange={handle} />
                  </div>
                </div>

                <div style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 20 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <UserCheck size={16} style={{ color: 'var(--success)', marginTop: 2, flexShrink: 0 }} />
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      Your registration will be reviewed by an admin before you can log in. You'll receive an auto-generated Roll Number (TH-XXXXX).
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button type="button" className="btn btn-ghost btn-lg" onClick={() => setStep(1)} style={{ flex: 1 }}>
                    ← Back
                  </button>
                  <button id="reg-submit" type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ flex: 2 }}>
                    {loading ? <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : null}
                    {loading ? 'Submitting…' : 'Submit Registration'}
                  </button>
                </div>
              </>
            )}
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--accent-light)', fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
