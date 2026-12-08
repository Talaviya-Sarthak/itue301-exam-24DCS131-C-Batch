const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const startTs = new Date().toISOString();
    console.log(
      `[REMINDER] start | ${startTs} | SMS queued for ${appointmentNo} (${doctorName}, ${date} at ${timeSlot})`
    );

    await delay(2000);

    const doneTs = new Date().toISOString();
    console.log(
      `[REMINDER] done  | ${doneTs} | SMS reminder sent for ${appointmentNo}`
    );
  } catch (err) {
    console.error('[REMINDER] error | Failed to process appointment reminder:', err.message);
  }
});
