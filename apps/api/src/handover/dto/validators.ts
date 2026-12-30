import { ValidateBy, type ValidationOptions } from 'class-validator';
import { isCalendarDate, isTimestamp, isUtcOffset } from '../../common/calendar.js';

function validateWith(
  name: string,
  validate: (value: unknown) => boolean,
  message: string,
  options?: ValidationOptions,
): PropertyDecorator {
  return ValidateBy(
    { name, validator: { validate, defaultMessage: () => `$property ${message}` } },
    options,
  );
}

export const IsCalendarDate = (options?: ValidationOptions) =>
  validateWith('isCalendarDate', isCalendarDate, 'must be a real date like 2026-05-30', options);

export const IsTimestamp = (options?: ValidationOptions) =>
  validateWith(
    'isTimestamp',
    isTimestamp,
    'must be a real timestamp with an offset, like 2026-05-30T00:45:00+08:00',
    options,
  );

export const IsUtcOffset = (options?: ValidationOptions) =>
  validateWith('isUtcOffset', isUtcOffset, 'must be a UTC offset like +08:00', options);
