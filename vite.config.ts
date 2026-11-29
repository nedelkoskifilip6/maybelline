import { defineConfig } from 'vite';
export default defineConfig({
  base: '/maybelline/',
  build: {
    target: 'es2022',
    rolldownOptions: { output: { codeSplitting: { groups: [
      { name: 'graphics', test: /node_modules\/three\// },
      { name: 'motion', test: /node_modules\/gsap\// },
    ] } } },
  },
});
