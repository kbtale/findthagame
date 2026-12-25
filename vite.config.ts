import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => ({
  define: {
    'import.meta.env.VITE_USE_GROQ': JSON.stringify(
      loadEnv(mode, process.cwd(), 'AI_PROVIDER').AI_PROVIDER?.trim().toLowerCase() === 'groq',
    ),
  },
  plugins: [TanStackRouterVite(), react(), tailwindcss()],
  resolve: {
    alias: [
      {
        find: /^lottie-web\/build\/player\/lottie_svg\.js$/,
        replacement: 'lottie-web/build/player/lottie_svg.js',
      },
      {
        find: /^lottie-web\/build\/player\/lottie_light\.js$/,
        replacement: 'lottie-web/build/player/lottie_light.js',
      },
      { find: /^lottie-web$/, replacement: 'lottie-web/build/player/lottie_light' },
      { find: '@', replacement: path.resolve(__dirname, './src') },
    ],
  },
}));
