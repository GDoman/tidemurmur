// Set this only when exporting the browser demo for the production /demo/ path.
// Standalone Expo and development keep the original root asset paths.
module.exports = ({ config }) =>
  process.env.TIDEMURMUR_WEB_BASE === "/demo"
    ? { ...config, experiments: { ...config.experiments, baseUrl: "/demo" } }
    : config;
