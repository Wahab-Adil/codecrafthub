/**
 * validate.js - Input validation for course payloads.
 * Returns { valid, values, errors } so routes can decide between 201 and 400.
 */
const config = require('./config');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function trimString(value) {
  return typeof value === 'string' ? value.trim() : value;
}

/**
 * Validate a course payload.
 *
 * @param {object} body            request body
 * @param {object} [options]
 * @param {boolean} [options.partial]  true for PUT/PATCH-style partial updates
 * @param {object}  [options.current]  existing course (merged for PUT)
 */
function validateCourse(body, { partial = false, current = null } = {}) {
  const errors = [];
  const values = {};

  if (!isPlainObject(body)) {
    return { valid: false, values: {}, errors: ['Request body must be a JSON object.'] };
  }

  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  // ---- name (required on create) -------------------------------------------
  if (has('name') || !partial) {
    const name = trimString(body.name);
    if (typeof name !== 'string' || name === '') {
      errors.push('name is required and must be a non-empty string.');
    } else if (name.length > config.limits.maxNameLength) {
      errors.push(`name must be at most ${config.limits.maxNameLength} characters.`);
    } else {
      values.name = name;
    }
  }

  // ---- description (optional string) ---------------------------------------
  if (has('description')) {
    const description = trimString(body.description);
    if (description === null || description === undefined || description === '') {
      values.description = '';
    } else if (typeof description !== 'string') {
      errors.push('description must be a string.');
    } else if (description.length > config.limits.maxDescriptionLength) {
      errors.push(
        `description must be at most ${config.limits.maxDescriptionLength} characters.`
      );
    } else {
      values.description = description;
    }
  }

  // ---- instructor (optional string) ----------------------------------------
  if (has('instructor')) {
    const instructor = trimString(body.instructor);
    if (instructor === null || instructor === undefined || instructor === '') {
      values.instructor = '';
    } else if (typeof instructor !== 'string') {
      errors.push('instructor must be a string.');
    } else if (instructor.length > config.limits.maxInstructorLength) {
      errors.push(
        `instructor must be at most ${config.limits.maxInstructorLength} characters.`
      );
    } else {
      values.instructor = instructor;
    }
  }

  // ---- target_date (optional, YYYY-MM-DD) ----------------------------------
  if (has('target_date')) {
    const targetDate = trimString(body.target_date);
    if (targetDate === null || targetDate === undefined || targetDate === '') {
      values.target_date = null;
    } else if (typeof targetDate !== 'string' || !DATE_RE.test(targetDate)) {
      errors.push('target_date must be a string in YYYY-MM-DD format.');
    } else if (Number.isNaN(Date.parse(`${targetDate}T00:00:00Z`))) {
      errors.push('target_date must be a real calendar date.');
    } else {
      values.target_date = targetDate;
    }
  }

  // ---- status (enum) -------------------------------------------------------
  if (has('status')) {
    const status = trimString(body.status);
    if (status === null || status === undefined || status === '') {
      values.status = current?.status || 'Not Started';
    } else if (!config.statuses.includes(status)) {
      errors.push(`status must be one of: ${config.statuses.join(', ')}.`);
    } else {
      values.status = status;
    }
  } else if (current) {
    values.status = current.status;
  }

  // ---- reject unknown fields (typo guard) ----------------------------------
  const allowed = ['name', 'description', 'instructor', 'target_date', 'status'];
  const unknown = Object.keys(body).filter((key) => !allowed.includes(key));
  if (unknown.length > 0) {
    errors.push(`Unknown field(s): ${unknown.join(', ')}. Allowed: ${allowed.join(', ')}.`);
  }

  return { valid: errors.length === 0, values, errors };
}

module.exports = { validateCourse, isPlainObject };
