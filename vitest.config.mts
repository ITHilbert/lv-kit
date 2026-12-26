import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'happy-dom',
    include: ['tests/vue3/**/*.test.ts'],
    // Dart Sass braucht für Bootstrap allein rund 4 s, unter Last mehr als die 5 s Standard.
    testTimeout: 30_000,
  },
})
