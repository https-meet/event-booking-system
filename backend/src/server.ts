import dotenv from 'dotenv';
import { buildApplication } from './composition-root';
import { parseEnv } from './config/env';

dotenv.config({ quiet: true });

const env = parseEnv(process.env);
const { app, prisma } = buildApplication(env);

const server = app.listen(env.PORT, () => {
  console.log(`API server listening on http://localhost:${env.PORT}`);
});

async function shutdown(): Promise<void> {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => {
  void shutdown();
});
process.on('SIGTERM', () => {
  void shutdown();
});
