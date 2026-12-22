import { createApp } from './app.ts';
import { loadConfig } from './config.ts';

const { port } = loadConfig(process.env);

// 127.0.0.1 means only this computer can connect.
createApp().listen(port, '127.0.0.1', (error) => {
  if (error) throw error;
  console.log(`API running at http://127.0.0.1:${port}/api/health`);
  console.log(`Swagger page at http://127.0.0.1:${port}/api/docs/`);
});
