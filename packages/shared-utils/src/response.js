function sendSuccess(res, data = null, arg2 = 200, arg3 = null) {
  let statusCode = 200;
  let message = null;
  let meta = null;

  if (typeof arg2 === 'string') {
    message = arg2;
    if (typeof arg3 === 'number') {
      statusCode = arg3;
    }
  } else if (typeof arg2 === 'number') {
    statusCode = arg2;
    meta = arg3;
  }

  const requestId = res.locals?.requestId || res.getHeader('x-request-id') || 'unknown';

  const payload = {
    success: true,
    ...(message && { message }),
    data,
    requestId
  };

  if (meta) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
}

function sendError(res, error, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
  const message = typeof error === 'string' ? error : error?.message || 'An unexpected error occurred';
  const resolvedCode = error?.code || code;
  const resolvedStatus = typeof error?.statusCode === 'number' ? error.statusCode : (typeof statusCode === 'number' ? statusCode : 500);
  const resolvedDetails = error?.details || details;
  const requestId = res.locals?.requestId || res.getHeader('x-request-id') || 'unknown';

  const payload = {
    success: false,
    error: {
      code: resolvedCode,
      message,
      ...(resolvedDetails && { details: resolvedDetails })
    },
    requestId
  };

  return res.status(resolvedStatus).json(payload);
}

module.exports = { sendSuccess, sendError };
