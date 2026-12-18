import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// Run: npx vitest run --config tests/balance/vitest.config.ts
export default defineConfig({
  root: decodeURIComponent(new URL('../..', import.meta.url).pathname),
  plugins: [tsconfigPaths()],
  test: { environment: 'node', include: ['tests/balance/**/*.test.ts'], testTimeout: 300000 },
});
