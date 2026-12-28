import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid identifier format');

/**
 * Validate req[source] against a Zod schema and assign parsed output.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(details[0]?.message || 'Validation failed', 400, details));
    }
    req[source] = result.data;
    next();
  };
}

/**
 * Validate MongoDB ObjectId route parameters before running handlers.
 */
export function validateObjectId(...paramNames) {
  const names = paramNames.length ? paramNames : ['id'];
  return (req, _res, next) => {
    for (const name of names) {
      const value = req.params?.[name];
      if (!objectIdSchema.safeParse(value).success) {
        return next(new AppError(`Invalid identifier format for ${name}`, 400));
      }
    }
    next();
  };
}
