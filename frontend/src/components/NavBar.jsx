import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-pill-link active' : 'nav-pill-link');

  return (
    <header className="skeuo-navbar">
      <div className="skeuo-navbar-inner">
        <Link to={token ? '/my-appointments' : '/'} className="brand-plate">
          <div className="brand-emblem">+</div>
          <div>
            <div className="brand-title">MediSlot</div>
            <div className="brand-sub">Clinic Appointment Desk</div>
          </div>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {!token && (
            <Link to="/" className={isActive('/')}>
              Login
            </Link>
          )}
          {token && role === 'patient' && (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}
          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')}>
              Doctor Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user-cluster">
            <span className="user-tag">
              <span>{user?.name || 'User'}</span>
              <span className="role-chip">{role}</span>
            </span>
            <button
              type="button"
              className="skeuo-btn skeuo-btn-neutral skeuo-btn-sm"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
