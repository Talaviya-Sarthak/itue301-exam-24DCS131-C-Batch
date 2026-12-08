const API_ROOT = '/api/v1';

const appointmentTransitions = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const getId = (value) => {
  if (!value) return null;
  return value._id ? value._id.toString() : value.toString();
};

const toPlainObject = (resource) =>
  typeof resource.toObject === 'function' ? resource.toObject() : resource;

const appointmentResource = (resource, role) => {
  const appointment = toPlainObject(resource);
  const id = getId(appointment._id);
  const doctorId = getId(appointment.doctorId);
  const links = {
    self: { href: `${API_ROOT}/appointments/${id}`, method: 'GET' },
    doctor: { href: `${API_ROOT}/doctors/${doctorId}`, method: 'GET' },
  };

  if (role === 'patient') {
    links.collection = { href: `${API_ROOT}/appointments/my`, method: 'GET' };
    if (appointment.status === 'booked') {
      links.cancel = {
        href: `${API_ROOT}/appointments/${id}/cancel`,
        method: 'PATCH',
      };
    }
  }

  if (role === 'doctor') {
    links.collection = { href: `${API_ROOT}/appointments`, method: 'GET' };
    const nextStatus = appointmentTransitions[appointment.status];
    if (nextStatus) {
      links.advanceStatus = {
        href: `${API_ROOT}/appointments/${id}/status`,
        method: 'PATCH',
        nextStatus,
      };
    }
  }

  return { ...appointment, _links: links };
};

const doctorResource = (resource) => {
  const doctor = toPlainObject(resource);
  const id = getId(doctor._id);
  return {
    ...doctor,
    _links: {
      self: { href: `${API_ROOT}/doctors/${id}`, method: 'GET' },
    },
  };
};

module.exports = { appointmentResource, doctorResource };
