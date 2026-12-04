/**
 * server.js - Entry point. Boots the CodeCraftHub API.
 *
 *   npm start        # http://localhost:5000
 *   PORT=8080 npm start
 */
const { createApp } = require('./src/app');
const store = require('./src/store');
const config = require('./src/config');

async function main() {
  await store.ensureDataFile();
  const app = createApp();

  const server = app.listen(config.port, config.host, () => {
    console.log('--------------------------------------------------');
    console.log('  CodeCraftHub API is running');
    console.log(`  http://localhost:${config.port}`);
    console.log(`  Dashboard: http://localhost:${config.port}/`);
    console.log(`  Data file: ${config.dataFile}`);
    console.log('--------------------------------------------------');
  });

  const shutdown = (signal) => {
    console.log(`\n${signal} received, shutting down...`);
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
