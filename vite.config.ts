import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],   // Including react as a plugin
  optimizeDeps: {
    exclude: ['lucide-react'],  // excluding pre-bundled icons library as it is not needed
  },
});

// ts - TypeScript, a superset of js which helps in error handling 
// vite - a part of Vue.js, helps in faster execution of js code by providing features like "Plugins", "Dev server for faster processing" etc
// jsx - syntax which let's you write HTML code in js file, it is also used in React.