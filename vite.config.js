import react from '@vitejs/plugin-react';

// base './' + HashRouter (see src/main.jsx) make the build work from any
// static host or sub-path, e.g. GitHub Pages project sites, with no
// server rewrites and no environment variables.
export default {
  plugins: [react()],
  base: './',
};
