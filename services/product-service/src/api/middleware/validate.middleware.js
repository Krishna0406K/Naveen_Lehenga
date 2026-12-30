const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    try {
      const dataToValidate = req[source];
      const parsed = schema.parse(dataToValidate);
      req[source] = parsed;
      next();
    } catch (err) {
      if (err.errors) {
        const details = err.errors.map(e => ({
          field: e.path.join('.'),
          message: e.message
        }));
        return next(new AppError('Validation failed', 400, ERROR_CODES.VALIDATION_ERROR, details));
      }
      next(err);
    }
  };
};

module.exports = { validate };
