const errorHandler = (err, req, res, _next) => {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join('; '),
      errors: messages,
    });
  }

  if (err.code === 11000) {
    const keyPattern = err.keyPattern || {};
    if (['doctorId', 'date', 'timeSlot'].every((field) => keyPattern[field])) {
      return res.status(409).json({
        success: false,
        message: 'This slot is already booked for the selected doctor and date',
      });
    }

    const duplicateFields = Object.keys(err.keyValue || {});
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'value';
    return res.status(409).json({
      success: false,
      message: `Duplicate ${fieldLabel}: already registered`,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'ID'} format`,
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    });
  }

  const statusCode = err.statusCode >= 400 && err.statusCode <= 599 ? err.statusCode : 500;
  if (statusCode >= 500) {
    console.error('[ERROR] Unhandled request error:', err);
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Internal server error' : err.message || 'Request failed',
  });
};

module.exports = errorHandler;
