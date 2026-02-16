import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#131724',
        bloom: '#F95D6A',
        cyan: '#4FC9DA',
        sand: '#F8F0D9'
      },
      boxShadow: {
        tile: '0 10px 30px rgba(16,22,44,0.22)'
      }
    }
  },
  plugins: []
};

export default config;
