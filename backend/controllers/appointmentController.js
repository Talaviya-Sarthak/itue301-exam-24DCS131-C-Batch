const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');
const parseMidnightUTC = require('../utils/appointmentDate');
const { appointmentResource } = require('../utils/resourceLinks');

const STATUS_TRANSITIONS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const generateAppointmentNo = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
};

const getSlotAvailability = async (req, res, next) => {
  const { doctorId, date } = req.query;
  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId is required',
    });
  }

  const normalizedDate = parseMidnightUTC(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'Valid appointment date is required',
    });
  }

  try {
    const appointments = await Appointment.find({
      doctorId,
      date: normalizedDate,
      status: { $ne: 'cancelled' },
    })
      .select('timeSlot -_id')
      .lean();

    return res.status(200).json({
      success: true,
      bookedTimeSlots: [...new Set(appointments.map((appointment) => appointment.timeSlot))],
      _links: {
        self: {
          href: `/api/v1/appointments/availability?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`,
          method: 'GET',
        },
        bookAppointment: { href: '/api/v1/appointments', method: 'POST' },
      },
    });
  } catch (err) {
    return next(err);
  }
};

const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot } = req.body;
    const visitType = req.body.visitType || 'in-person';
    const normalizedDate = req.normalizedAppointmentDate;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist or is currently unavailable',
      });
    }

    const existingAppointment = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: 'This slot is already booked for the selected doctor and date',
        _links: {
          availability: {
            href: `/api/v1/appointments/availability?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(req.body.date)}`,
            method: 'GET',
          },
        },
      });
    }

    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date: normalizedDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: normalizedDate.toISOString().split('T')[0],
      timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment: appointmentResource(appointment, 'patient'),
      _links: {
        myAppointments: { href: '/api/v1/appointments/my', method: 'GET' },
        doctors: { href: '/api/v1/doctors', method: 'GET' },
      },
    });
  } catch (err) {
    return next(err);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments: appointments.map((appointment) => appointmentResource(appointment, 'patient')),
      _links: {
        self: { href: '/api/v1/appointments/my', method: 'GET' },
        bookAppointment: { href: '/api/v1/appointments', method: 'POST' },
      },
    });
  } catch (err) {
    return next(err);
  }
};

const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name phone');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (req.user.role === 'patient' && appointment.patientId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only view your own appointment',
      });
    }

    const role = req.user.role === 'doctor' ? 'doctor' : 'patient';
    return res.status(200).json({
      success: true,
      appointment: appointmentResource(appointment, role),
      _links: {
        collection: {
          href: role === 'doctor' ? '/api/v1/appointments' : '/api/v1/appointments/my',
          method: 'GET',
        },
      },
    });
  } catch (err) {
    return next(err);
  }
};

const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name phone');

    return res.status(200).json({
      success: true,
      appointments: appointments.map((appointment) => appointmentResource(appointment, 'doctor')),
      _links: {
        self: { href: '/api/v1/appointments', method: 'GET' },
        doctors: { href: '/api/v1/doctors', method: 'GET' },
      },
    });
  } catch (err) {
    return next(err);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointment',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only appointments with status "booked" can be cancelled',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment: appointmentResource(appointment, 'patient'),
      _links: {
        myAppointments: { href: '/api/v1/appointments/my', method: 'GET' },
      },
    });
  } catch (err) {
    return next(err);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const nextStatus = STATUS_TRANSITIONS[appointment.status];
    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Cannot move appointment forward from "${appointment.status}"`,
      });
    }

    if (req.body && req.body.status !== undefined && req.body.status !== nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: "${appointment.status}" can only move forward to "${nextStatus}"`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name phone');

    return res.status(200).json({
      success: true,
      appointment: appointmentResource(appointment, 'doctor'),
      _links: {
        appointmentQueue: { href: '/api/v1/appointments', method: 'GET' },
      },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getSlotAvailability,
  bookAppointment,
  getMyAppointments,
  getAppointmentById,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
