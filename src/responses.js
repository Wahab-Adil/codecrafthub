/**
 * responses.js - Consistent JSON response envelope used by every endpoint.
 *
 *   success -> { "success": true,  "count": n, "data": ... }
 *   error   -> { "success": false, "error": { "code", "message", "details"? } }
 */
function success(res, status, data, extra = {}) {
  const body = { success: true, ...extra, data };
  return res.status(status).json(body);
}

function error(res, status, code, message, details) {
  const body = { success: false, error: { code, message } };
  if (details !== undefined) body.error.details = details;
  return res.status(status).json(body);
}

module.exports = { success, error };
