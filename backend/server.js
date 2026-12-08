require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');
const Appointment = require('./models/Appointment');

// Register event listeners once at server startup
require('./listeners/reminderListener');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    await Appointment.init();
    app.listen(PORT, () => {
      console.log(`[SERVER] MediSlot backend listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('[SERVER] Startup failed:', err.message);
    process.exit(1);
  }
};

startServer();
