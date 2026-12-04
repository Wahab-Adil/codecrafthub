/**
 * stats.js - aggregate statistics about the course catalog.
 * Exposed both as GET /api/stats and GET /api/courses/stats.
 */
const config = require('./config');
const store = require('./store');
const { success } = require('./responses');

async function statsHandler(req, res, next) {
  try {
    const courses = await store.readAll();
    const byStatus = Object.fromEntries(config.statuses.map((status) => [status, 0]));
    const byInstructor = {};

    for (const course of courses) {
      const status = course.status || 'Not Started';
      byStatus[status] = (byStatus[status] || 0) + 1;
      const instructor = course.instructor || 'Unassigned';
      byInstructor[instructor] = (byInstructor[instructor] || 0) + 1;
    }

    const today = new Date().toISOString().slice(0, 10);
    const overdue = courses.filter(
      (course) =>
        course.target_date &&
        course.target_date < today &&
        ['Not Started', 'In Progress'].includes(course.status)
    ).length;

    return success(res, 200, {
      totalCourses: courses.length,
      byStatus,
      byInstructor,
      overdue,
      completionRate:
        courses.length === 0 ? 0 : Math.round((byStatus.Completed / courses.length) * 100)
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { statsHandler };
