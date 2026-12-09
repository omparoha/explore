import { connectDB, disconnectDB } from './config/db.js';
import { env, validateEnv } from './config/env.js';
import { createApp } from './app.js';

async function bootstrap() {
  validateEnv();
  await connectDB();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[Server] Explore API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}. Closing gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[Server] Startup failed:', err.message);
  process.exit(1);
});
