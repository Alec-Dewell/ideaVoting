import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { openDatabase } from './db/database.ts';
import { seedIfEmpty } from './db/seed.ts';
import { createJiraClient } from './jira/index.ts';
import { createRoutes } from './routes.ts';

const config = loadConfig(process.env);

// Nothing uses this yet (IV-18 will), but a bad setting should stop the start-up.
createJiraClient(config.jiraMode);

// Creates the database and its made-up data the first time the app runs.
const db = openDatabase(config.databaseFile);
seedIfEmpty(db);

const routes = createRoutes({ db, userSwitcher: config.userSwitcher });

// 127.0.0.1 means only this computer can connect.
createApp(routes).listen(config.port, '127.0.0.1', (error) => {
  if (error) throw error;
  console.log(`API running at http://127.0.0.1:${config.port}/api/health`);
  console.log(`Swagger page at http://127.0.0.1:${config.port}/api/docs/`);
});
