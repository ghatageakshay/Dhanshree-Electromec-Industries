import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { expireOutdatedSubscriptions } from './services/paymentService.js';

async function start() {
  await connectDB();
  await expireOutdatedSubscriptions();
  setInterval(() => {
    expireOutdatedSubscriptions().catch((err) =>
      console.error('Subscription expiry job error:', err)
    );
  }, 60 * 60 * 1000);

  const app = createApp();
  app.listen(env.port, () => {
    console.log(
      `Dhanashree Electromech API running on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
