/**
 * courses.routes.js - CRUD routes for /api/courses
 *
 *   GET    /api/courses          list (supports ?status=&search=&sort=&order=)
 *   GET    /api/courses/:id      read one
 *   POST   /api/courses          create           -> 201
 *   PUT    /api/courses/:id      full update      -> 200
 *   PATCH  /api/courses/:id      partial update   -> 200
 *   DELETE /api/courses/:id      delete           -> 200
 */
const express = require('express');
const crypto = require('crypto');
const config = require('./config');
const store = require('./store');
const { success, error } = require('./responses');
const { validateCourse } = require('./validate');
const { statsHandler } = require('./stats');

const router = express.Router();

const newId = () => `crs_${crypto.randomBytes(5).toString('hex')}`;
const nowIso = () => new Date().toISOString();

/** Find by id, case-insensitive on the id itself (ids are generated lowercase). */
function findById(courses, id) {
  return courses.find((course) => String(course.id).toLowerCase() === String(id).toLowerCase());
}

// ---------------------------------------------------------------------- list
router.get('/', async (req, res, next) => {
  try {
    let courses = await store.readAll();
    const { status, search, sort, order } = req.query;

    if (status) {
      if (!config.statuses.includes(status)) {
        return error(
          res,
          400,
          'INVALID_STATUS',
          `status filter must be one of: ${config.statuses.join(', ')}.`,
          { allowed: config.statuses }
        );
      }
      courses = courses.filter((course) => course.status === status);
    }

    if (search) {
      const needle = String(search).toLowerCase();
      courses = courses.filter((course) =>
        [course.name, course.description, course.instructor]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(needle))
      );
    }

    const sortable = ['name', 'target_date', 'status', 'createdAt', 'updatedAt'];
    const sortKey = sortable.includes(sort) ? sort : 'createdAt';
    const direction = String(order).toLowerCase() === 'asc' ? 1 : -1;
    courses.sort((a, b) => {
      const left = a[sortKey] ?? '';
      const right = b[sortKey] ?? '';
      if (left === right) return 0;
      return left > right ? direction : -direction;
    });

    return success(res, 200, courses, { count: courses.length });
  } catch (err) {
    return next(err);
  }
});

// ---------------------------------------------------------------- read one
router.get('/:id', async (req, res, next) => {
  try {
    const courses = await store.readAll();
    const course = findById(courses, req.params.id);
    if (!course) {
      return error(res, 404, 'COURSE_NOT_FOUND', `No course found with id "${req.params.id}".`);
    }
    return success(res, 200, course);
  } catch (err) {
    return next(err);
  }
});

// ------------------------------------------------------------------- create
router.post('/', async (req, res, next) => {
  try {
    const { valid, values, errors } = validateCourse(req.body);
    if (!valid) {
      return error(res, 400, 'VALIDATION_ERROR', 'Invalid course payload.', errors);
    }

    const timestamp = nowIso();
    const course = {
      id: newId(),
      name: values.name,
      description: values.description ?? '',
      instructor: values.instructor ?? '',
      target_date: values.target_date ?? null,
      status: values.status || 'Not Started',
      createdAt: timestamp,
      updatedAt: timestamp
    };

    await store.mutate((courses) => ({ courses: [...courses, course], result: course }));

    res.set('Location', `/api/courses/${course.id}`);
    return success(res, 201, course);
  } catch (err) {
    return next(err);
  }
});

// ------------------------------------------------------- update (full/partial)
async function updateCourse(req, res, next, { partial }) {
  try {
    const existing = findById(await store.readAll(), req.params.id);
    if (!existing) {
      return error(res, 404, 'COURSE_NOT_FOUND', `No course found with id "${req.params.id}".`);
    }

    const { valid, values, errors } = validateCourse(req.body, { partial, current: existing });
    if (!valid) {
      return error(res, 400, 'VALIDATION_ERROR', 'Invalid course payload.', errors);
    }

    const updated = {
      ...existing,
      ...values,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: nowIso()
    };

    const result = await store.mutate((courses) => ({
      courses: courses.map((course) => (course.id === existing.id ? updated : course)),
      result: updated
    }));

    return success(res, 200, result);
  } catch (err) {
    return next(err);
  }
}

router.put('/:id', (req, res, next) => updateCourse(req, res, next, { partial: false }));
router.patch('/:id', (req, res, next) => updateCourse(req, res, next, { partial: true }));

// ------------------------------------------------------------------- delete
router.delete('/:id', async (req, res, next) => {
  try {
    const courses = await store.readAll();
    const existing = findById(courses, req.params.id);
    if (!existing) {
      return error(res, 404, 'COURSE_NOT_FOUND', `No course found with id "${req.params.id}".`);
    }

    await store.mutate((all) => ({
      courses: all.filter((course) => course.id !== existing.id),
      result: existing
    }));

    return success(res, 200, { id: existing.id, name: existing.name, deleted: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
