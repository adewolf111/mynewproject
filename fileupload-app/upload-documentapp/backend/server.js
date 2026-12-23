import { createApp } from './src/app.js';
import { config } from './src/config/index.js';
import { ensureDirs } from './src/services/store.service.js';

await ensureDirs();

createApp().listen(config.port, () => {
  console.log(`\n  upload-documentapp API`);
  console.log(`  ➜  http://localhost:${config.port}/api/health`);
  console.log(`  ➜  storage: ${config.paths.storage}`);
  console.log(`  ➜  CORS allowed for: ${config.corsOrigin}\n`);
});
