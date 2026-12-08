const express = require('express');
const {
  getSlotAvailability,
  bookAppointment,
  getMyAppointments,
  getAppointmentById,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
} = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

const router = express.Router();

router.get('/availability', getSlotAvailability);
router.post('/', authGuard, authorize('patient'), validateAppointment, bookAppointment);
router.get('/my', authGuard, authorize('patient'), getMyAppointments);
router.get('/:id', authGuard, getAppointmentById);
router.get('/', authGuard, authorize('doctor'), getAllAppointments);
router.patch('/:id/cancel', authGuard, cancelAppointment);
router.patch('/:id/status', authGuard, authorize('doctor'), updateAppointmentStatus);

module.exports = router;
