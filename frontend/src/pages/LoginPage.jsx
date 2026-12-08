import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../services/api';

export default function LoginPage() {
  const { login, user, token, role } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { name, email, phone, password };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Authentication failed. Please check your details.');
        return;
      }

      login(data.user, data.token);
      if (data.user?.role === 'doctor') {
        navigate('/doctor');
      } else {
        navigate('/my-appointments');
      }
    } catch {
      setError('Unable to reach MediSlot server. Please verify the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="clipboard-wrap">
      <div className="clipboard-clip" aria-hidden="true" />
      <section className="skeuo-card">
        <div className="skeuo-card-header">
          <div>
            <h1 className="page-title">
              {mode === 'login' ? 'Clinic Reception Sign In' : 'Patient Registration'}
            </h1>
            <p className="page-subtitle">
              {mode === 'login'
                ? 'Access your MediSlot appointment ledger or doctor console.'
                : 'Create a patient record to book in-person or video consultations.'}
            </p>
          </div>
        </div>

        {token && user && (
          <div className="skeuo-alert skeuo-alert-info" style={{ marginBottom: '1rem' }}>
            Signed in as <strong>{user.name}</strong> ({role}).{' '}
            <button
              type="button"
              className="skeuo-btn skeuo-btn-neutral skeuo-btn-sm"
              style={{ marginLeft: '0.5rem' }}
              onClick={() => navigate(role === 'doctor' ? '/doctor' : '/my-appointments')}
            >
              Go to Dashboard
            </button>
          </div>
        )}

        <div className="segmented-well" style={{ marginBottom: '1.25rem' }}>
          <button
            type="button"
            className={`segment-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`segment-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register Patient
          </button>
        </div>

        {error && (
          <div className="skeuo-alert skeuo-alert-error" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="form-field">
                <label className="field-label" htmlFor="name">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  className="skeuo-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Shah"
                  required
                />
              </div>

              <div className="form-field">
                <label className="field-label" htmlFor="phone">
                  10-Digit Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  className="skeuo-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  pattern="[0-9]{10}"
                  required
                />
              </div>
            </>
          )}

          <div className="form-field">
            <label className="field-label" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="skeuo-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </div>

          <div className="form-field">
            <label className="field-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="skeuo-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="skeuo-btn skeuo-btn-primary" disabled={loading}>
            {loading
              ? 'Verifying credentials…'
              : mode === 'login'
                ? 'Sign In to MediSlot'
                : 'Create Patient Account'}
          </button>
        </form>
      </section>
    </div>
  );
}
