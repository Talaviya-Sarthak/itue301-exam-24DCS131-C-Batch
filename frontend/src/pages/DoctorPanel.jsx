import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../services/api';

const NEXT_STATUS_LABEL = {
  booked: 'Check In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Complete Visit',
};

export default function DoctorPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (role !== 'doctor') return;
    let ignore = false;

    const loadDoctorWorkspace = async () => {
      setLoading(true);
      try {
        const [apptRes, docRes] = await Promise.all([
          fetch(`${API_URL}/appointments`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/doctors`),
        ]);

        if (apptRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const apptData = await apptRes.json();
        const docData = await docRes.json();

        if (!ignore) {
          setAppointments(apptData.appointments || []);
          setDoctors(docData.doctors || []);
        }
      } catch {
        if (!ignore) {
          setFeedback('Unable to load live queue data.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadDoctorWorkspace();
    return () => {
      ignore = true;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleAdvanceStatus = async (appointmentId) => {
    setFeedback('');
    try {
      const res = await fetch(`${API_URL}/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.message || 'Status transition failed.');
        return;
      }
      setAppointments((prev) =>
        prev.map((a) => (a._id === data.appointment._id ? data.appointment : a))
      );
    } catch {
      setFeedback('Network error updating appointment status.');
    }
  };

  const handleToggleAvailability = async (doctorId) => {
    setFeedback('');
    try {
      const res = await fetch(`${API_URL}/doctors/${doctorId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.message || 'Could not update doctor availability.');
        return;
      }
      setDoctors((prev) =>
        prev.map((d) => (d._id === data.doctor._id ? data.doctor : d))
      );
    } catch {
      setFeedback('Network error toggling availability.');
    }
  };

  return (
    <section className="skeuo-card">
      <div className="skeuo-card-header">
        <div>
          <h1 className="page-title">Doctor Panel</h1>
          <p className="page-subtitle">
            Lazy-loaded clinical tools for advancing patient visit status and managing clinic
            availability.
          </p>
        </div>
      </div>

      <div className="skeuo-alert skeuo-alert-info" style={{ marginBottom: '1.25rem' }}>
        <strong>Status Update Console:</strong> Move active patient visits forward strictly in the
        clinical sequence: <code>booked → checked-in → in-consultation → completed</code>.
      </div>

      {feedback && (
        <div className="skeuo-alert skeuo-alert-error" style={{ marginBottom: '1rem' }}>
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="loading-plate">
          <span className="spinner" />
          <span>Loading doctor console…</span>
        </div>
      ) : (
        <div className="two-col-layout">
          <div>
            <h2 className="page-title" style={{ fontSize: '1.15rem', marginBottom: '0.85rem' }}>
              Patient Visit Queue
            </h2>
            {appointments.length === 0 ? (
              <div className="skeuo-alert skeuo-alert-info">
                No appointments scheduled yet. Status update controls appear here as patients book.
              </div>
            ) : (
              <div className="form-grid">
                {appointments.map((appt) => (
                  <div key={appt._id} className="appointment-slip" style={{ padding: '1rem' }}>
                    <div className="slip-top-bar">
                      <span className="slip-number">{appt.appointmentNo}</span>
                      <span className="role-chip">{appt.status}</span>
                    </div>
                    <div style={{ fontWeight: 700 }}>
                      {appt.patientId?.name || 'Patient'} — {appt.doctorId?.name || 'Doctor'}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                      {new Date(appt.date).toLocaleDateString('en-GB', { timeZone: 'UTC' })} at{' '}
                      {appt.timeSlot} ({appt.visitType})
                    </div>
                    {NEXT_STATUS_LABEL[appt.status] && (
                      <button
                        type="button"
                        className="skeuo-btn skeuo-btn-primary skeuo-btn-sm"
                        onClick={() => handleAdvanceStatus(appt._id)}
                      >
                        {NEXT_STATUS_LABEL[appt.status]}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="page-title" style={{ fontSize: '1.15rem', marginBottom: '0.85rem' }}>
              Doctor Availability (Cache Invalidation)
            </h2>
            <div className="form-grid">
              {doctors.map((doc) => (
                <div
                  key={doc._id}
                  className="slip-meta-cell"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.8rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{doc.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                      {doc.specialization} · {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="skeuo-btn skeuo-btn-neutral skeuo-btn-sm"
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    Toggle
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
