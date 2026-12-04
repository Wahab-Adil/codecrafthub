/**
 * config.js - Central configuration for the CodeCraftHub API.
 * Every value can be overridden with an environment variable so the same
 * code runs locally, in tests, or in a container.
 */
const path = require('path');

const config = {
  port: Number(process.env.PORT) || 5000,
  host: process.env.HOST || '0.0.0.0',

  // JSON file that acts as our "database" (no DB required for this project).
  dataFile: process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'courses.json'),

  // CORS: comma separated list of allowed origins, or "*" to allow any origin
  // (handy for the Bolt-generated dashboard, which may be served from a
  // file:// URL or an arbitrary preview host).
  corsOrigins: (process.env.CORS_ORIGINS || '*')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  // Allowed values for the course `status` field (the spec's status enum).
  statuses: ['Not Started', 'In Progress', 'Completed'],

  // Simple guard rails.
  limits: {
    maxNameLength: 120,
    maxInstructorLength: 120,
    maxDescriptionLength: 2000
  }
};

module.exports = config;
