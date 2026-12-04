/**
 * store.js - A tiny JSON file backed data store (no database required).
 *
 * Responsibilities:
 *  - make sure the data file exists (seeding an empty array when missing)
 *  - read / write the whole collection atomically-ish (write temp, then rename)
 *  - serialise writes through a promise queue so concurrent requests cannot
 *    interleave and corrupt the file
 */
const fs = require('fs/promises');
const path = require('path');
const config = require('./config');

/** Serialises every write so parallel requests cannot clobber each other. */
let writeQueue = Promise.resolve();

function enqueue(task) {
  const run = writeQueue.then(task, task);
  // Keep the queue alive even if a task rejects.
  writeQueue = run.catch(() => {});
  return run;
}

async function ensureDataFile() {
  await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
  try {
    const raw = await fs.readFile(config.dataFile, 'utf8');
    if (raw.trim() === '') throw new Error('empty');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('not an array');
  } catch {
    // Missing, empty, or corrupt file: start from an empty collection.
    await fs.writeFile(config.dataFile, '[]\n', 'utf8');
  }
}

async function readAll() {
  await ensureDataFile();
  const raw = await fs.readFile(config.dataFile, 'utf8');
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAll(courses) {
  return enqueue(async () => {
    await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
    const tmp = `${config.dataFile}.tmp`;
    await fs.writeFile(tmp, `${JSON.stringify(courses, null, 2)}\n`, 'utf8');
    await fs.rename(tmp, config.dataFile);
    return courses;
  });
}

/** Read-modify-write helper: the mutator receives the array and returns its result. */
async function mutate(mutator) {
  return enqueue(async () => {
    const courses = await readAll();
    const { courses: nextCourses, result } = await mutator(courses);
    await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
    const tmp = `${config.dataFile}.tmp`;
    await fs.writeFile(tmp, `${JSON.stringify(nextCourses, null, 2)}\n`, 'utf8');
    await fs.rename(tmp, config.dataFile);
    return result;
  });
}

module.exports = { ensureDataFile, readAll, writeAll, mutate };
