const STATUS_COLOR_MAP = {
  booked: {
    bg: 'linear-gradient(180deg, #E2EEFB 0%, #CCE0F7 100%)',
    text: '#1D4674',
    border: '#9DC0EA',
    dot: '#2E6DB4',
  },
  'checked-in': {
    bg: 'linear-gradient(180deg, #E2F2EA 0%, #C6E5D6 100%)',
    text: '#17675C',
    border: '#A8C9B5',
    dot: '#238575',
  },
  'in-consultation': {
    bg: 'linear-gradient(180deg, #FDF1E0 0%, #F9DFBE 100%)',
    text: '#8A5616',
    border: '#E6A34B',
    dot: '#E6A34B',
  },
  completed: {
    bg: 'linear-gradient(180deg, #E3F4EC 0%, #C9EAD9 100%)',
    text: '#1F5C41',
    border: '#3D9970',
    dot: '#3D9970',
  },
  cancelled: {
    bg: 'linear-gradient(180deg, #F0EFEA 0%, #E2E1D9 100%)',
    text: '#777D73',
    border: '#DCDDD2',
    dot: '#777D73',
  },
};

function formatDateDDMMYYYY(rawDate) {
  if (!rawDate) return '--/--/----';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  const dd = String(parsed.getUTCDate()).padStart(2, '0');
  const mm = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const palette = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;

  return (
    <article className="appointment-slip">
      <div className="slip-top-bar">
        <span className="slip-number">{appointmentNo}</span>
        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span
            className="status-pill"
            style={{
              background: palette.bg,
              color: palette.text,
              borderColor: palette.border,
            }}
          >
            <span className="status-dot" style={{ backgroundColor: palette.dot }} />
            {status}
          </span>
        </div>
      </div>

      <h3 className="slip-doctor">{doctorName}</h3>

      <div className="slip-meta-grid">
        <div className="slip-meta-cell">
          <span className="slip-meta-label">Date</span>
          <span className="slip-meta-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div className="slip-meta-cell">
          <span className="slip-meta-label">Time Slot</span>
          <span className="slip-meta-value">{timeSlot}</span>
        </div>
        <div className="slip-meta-cell">
          <span className="slip-meta-label">Visit Type</span>
          <span className="slip-meta-value">{visitType}</span>
        </div>
        <div className="slip-meta-cell">
          <span className="slip-meta-label">Consultation Fee</span>
          <span className="slip-meta-value">₹{fee}</span>
        </div>
      </div>

      <div className="slip-footer">
        <span className="slip-fee">Paid / Due: ₹{fee}</span>
        {status === 'booked' && (
          <button
            type="button"
            className="skeuo-btn skeuo-btn-danger"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
