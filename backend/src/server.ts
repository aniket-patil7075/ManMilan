import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

async function bootstrap() {
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    console.log(`[ManMilan Backend] Running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[ManMilan Backend] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch(err => {
  console.error('[ManMilan Backend] Fatal startup error:', err);
  process.exit(1);
});
