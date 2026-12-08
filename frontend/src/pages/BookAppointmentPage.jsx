import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL, ALLOWED_TIME_SLOTS } from '../services/api';

function getTodayDateString() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');
  const [bookedTimeSlots, setBookedTimeSlots] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedConfirmation, setBookedConfirmation] = useState(null);

  useEffect(() => {
    let ignore = false;

    const fetchDoctors = async () => {
      setDoctorsLoading(true);
      setDoctorsError('');
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load doctors');
        }
        if (!ignore) {
          const list = data.doctors || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (!ignore) {
          setDoctorsError(err.message || 'Unable to load clinic doctors.');
        }
      } finally {
        if (!ignore) {
          setDoctorsLoading(false);
        }
      }
    };

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!doctorId || !date) {
      setBookedTimeSlots([]);
      setAvailabilityError('');
      setAvailabilityLoading(false);
      return undefined;
    }

    let ignore = false;

    const fetchAvailability = async () => {
      setAvailabilityLoading(true);
      setAvailabilityError('');
      setBookedTimeSlots([]);
      try {
        const params = new URLSearchParams({ doctorId, date });
        const res = await fetch(`${API_URL}/appointments/availability?${params}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Unable to check appointment availability.');
        }
        if (!ignore) {
          setBookedTimeSlots(data.bookedTimeSlots || []);
        }
      } catch (err) {
        if (!ignore) {
          setBookedTimeSlots([]);
          setAvailabilityError(err.message || 'Unable to check appointment availability.');
        }
      } finally {
        if (!ignore) {
          setAvailabilityLoading(false);
        }
      }
    };

    fetchAvailability();
    return () => {
      ignore = true;
    };
  }, [doctorId, date]);

  useEffect(() => {
    if (bookedTimeSlots.includes(timeSlot)) {
      setTimeSlot(ALLOWED_TIME_SLOTS.find((slot) => !bookedTimeSlots.includes(slot)) || '');
    }
  }, [bookedTimeSlots, timeSlot]);

  // Derived strictly during render from selected doctor and visit type
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedConfirmation(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setBookedTimeSlots((slots) => [...new Set([...slots, timeSlot])]);
        }
        setSubmitError(data.message || 'Could not complete appointment booking.');
        return;
      }

      setBookedConfirmation(data.appointment);
      setBookedTimeSlots((slots) => [...new Set([...slots, timeSlot])]);
    } catch {
      setSubmitError('Network error while booking appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="two-col-layout">
      <section className="skeuo-card">
        <div className="skeuo-card-header">
          <div>
            <h1 className="page-title">Book Consultation Slot</h1>
            <p className="page-subtitle">
              Reserve a conflict-free time slot. Video consultations receive an automatic 20% fee
              reduction.
            </p>
          </div>
        </div>

        {doctorsLoading ? (
          <div className="loading-plate">
            <span className="spinner" />
            <span>Loading clinic specialists…</span>
          </div>
        ) : doctorsError ? (
          <div className="skeuo-alert skeuo-alert-error">{doctorsError}</div>
        ) : (
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="form-field">
              <label className="field-label" htmlFor="doctor">
                Select Doctor
              </label>
              <select
                id="doctor"
                className="skeuo-select"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">-- Choose a Specialist --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                    {doc.name} — {doc.specialization} 
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="field-label" htmlFor="date">
                Appointment Date
              </label>
              <input
                id="date"
                type="date"
                className="skeuo-input"
                min={getTodayDateString()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="field-label" htmlFor="timeSlot">
                Time Slot
              </label>
              <select
                id="timeSlot"
                className="skeuo-select"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                disabled={availabilityLoading || Boolean(availabilityError) || !doctorId}
                required
              >
                {!timeSlot && (
                  <option value="" disabled>
                    No available slots
                  </option>
                )}
                {ALLOWED_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot} disabled={bookedTimeSlots.includes(slot)}>
                    {bookedTimeSlots.includes(slot) ? `${slot} — Booked` : slot}
                  </option>
                ))}
              </select>
              {availabilityLoading && (
                <span className="page-subtitle" aria-live="polite">
                  Checking this doctor’s available slots…
                </span>
              )}
              {availabilityError && (
                <div className="skeuo-alert skeuo-alert-error">{availabilityError}</div>
              )}
              {!availabilityLoading &&
                !availabilityError &&
                bookedTimeSlots.length === ALLOWED_TIME_SLOTS.length && (
                  <div className="skeuo-alert skeuo-alert-info" aria-live="polite">
                    All time slots are booked for this doctor on this date.
                  </div>
                )}
            </div>

            <div className="form-field">
              <span className="field-label">Visit Type</span>
              <div className="segmented-well">
                <button
                  type="button"
                  className={`segment-btn ${visitType === 'in-person' ? 'active' : ''}`}
                  onClick={() => setVisitType('in-person')}
                >
                  In-Person Visit (100%)
                </button>
                <button
                  type="button"
                  className={`segment-btn ${visitType === 'video' ? 'active' : ''}`}
                  onClick={() => setVisitType('video')}
                >
                  Video Consult (80%)
                </button>
              </div>
            </div>

            <div className="fee-counter-box" aria-live="polite">
              <span className="fee-counter-label">Payable fee:</span>
              <span className="fee-counter-amount">
                {selectedDoctor ? `₹${payableFee}` : '₹—'}
              </span>
            </div>

            {submitError && <div className="skeuo-alert skeuo-alert-error">{submitError}</div>}

            {bookedConfirmation && (
              <div className="skeuo-alert skeuo-alert-success">
                Appointment confirmed! Reference No:{' '}
                <strong>{bookedConfirmation.appointmentNo}</strong> (Fee: ₹{bookedConfirmation.fee})
              </div>
            )}

            <button
              type="submit"
              className="skeuo-btn skeuo-btn-primary"
              disabled={
                submitting ||
                !doctorId ||
                availabilityLoading ||
                Boolean(availabilityError) ||
                !timeSlot ||
                bookedTimeSlots.includes(timeSlot)
              }
            >
              {submitting ? 'Confirming Booking…' : 'Confirm Appointment'}
            </button>
          </form>
        )}
      </section>

      <aside className="skeuo-card">
        <div className="skeuo-card-header">
          <div>
            <h2 className="page-title" style={{ fontSize: '1.2rem' }}>
              Clinic Fee & Slot Directory
            </h2>
            <p className="page-subtitle">Live availability synced from the MediSlot desk</p>
          </div>
        </div>

        <div className="form-grid">
          {doctors.map((doc) => (
            <div
              key={doc._id}
              className="slip-meta-cell"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 0.9rem',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{doc.name}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                  {doc.specialization} · ₹{doc.consultationFee} (Video: ₹
                  {Math.round(doc.consultationFee * 0.8)})
                </div>
              </div>
              <span
                className="status-pill"
                style={{
                  background: doc.isAvailable
                    ? 'linear-gradient(180deg, #E3F4EC 0%, #C9EAD9 100%)'
                    : 'linear-gradient(180deg, #FBECEC 0%, #F5D7D5 100%)',
                  color: doc.isAvailable ? '#1D5C40' : '#8A2B26',
                  borderColor: doc.isAvailable ? 'var(--success)' : 'var(--danger)',
                }}
              >
                {doc.isAvailable ? 'Available' : 'Unavailable'}
              </span>
            </div>
          ))}
          {!doctorsLoading && doctors.length === 0 && (
            <p className="page-subtitle">No doctors registered in the clinic yet.</p>
          )}
        </div>
      </aside>
    </div>
  );
}
