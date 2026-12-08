const Doctor = require('../models/Doctor');
const cache = require('../config/cache');
const { doctorResource } = require('../utils/resourceLinks');

const DOCTORS_CACHE_KEY = 'doctors:all';

const getDoctorById = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    return res.status(200).json({
      success: true,
      doctor: doctorResource(doctor),
      _links: {
        self: { href: `/api/v1/doctors/${doctor._id}`, method: 'GET' },
        doctors: { href: '/api/v1/doctors', method: 'GET' },
      },
    });
  } catch (err) {
    return next(err);
  }
};

const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors.map(doctorResource),
        _links: {
          self: { href: '/api/v1/doctors', method: 'GET' },
          bookAppointment: { href: '/api/v1/appointments', method: 'POST' },
        },
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      doctors: doctors.map(doctorResource),
      _links: {
        self: { href: '/api/v1/doctors', method: 'GET' },
        bookAppointment: { href: '/api/v1/appointments', method: 'POST' },
      },
    });
  } catch (err) {
    return next(err);
  }
};

const toggleDoctorAvailability = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor: doctorResource(doctor),
      _links: {
        self: { href: `/api/v1/doctors/${doctor._id}`, method: 'GET' },
        toggleAvailability: { href: `/api/v1/doctors/${doctor._id}`, method: 'PATCH' },
      },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getDoctors, getDoctorById, toggleDoctorAvailability };
