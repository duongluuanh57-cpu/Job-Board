import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    testTimeout: 60000, // Longer timeout for database operations
    hookTimeout: 60000, // Longer timeout for setup/teardown
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        'tests/unit/',
        'tests/helpers/',
        '**/*.d.ts',
        'src/scripts/',
        'vitest.config.ts',
        'vitest.integration.config.ts',
      ],
      reportsDirectory: './coverage/integration'
    },
    // Only run integration tests
    include: [
      'tests/integration/**/*.test.ts',
      'tests/integration/**/*.spec.ts'
    ],
    // Run tests sequentially to avoid database conflicts
    pool: 'forks',
    poolOptions: {
      forks: {
        singleFork: true
      }
    },
    // Retry failed tests once (useful for flaky database tests)
    retry: 1,
    // Bail on first failure in CI
    bail: process.env.CI ? 1 : 0
  },
});