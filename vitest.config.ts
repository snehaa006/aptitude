import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['worker/testing/**/*.test.ts', 'shared/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
  },
})
