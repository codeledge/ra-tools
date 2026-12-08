const path = require("path");

/** @type {import('next').NextConfig} */

const nextConfig = {
  reactStrictMode: true,
  serverRuntimeConfig: {
    PROJECT_ROOT: __dirname,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      // ESM ra-ui-materialui default-imports CJS icon files; without this,
      // webpack treats the CJS module namespace as the component (got: object).
      "@mui/icons-material": path.resolve(
        __dirname,
        "../../node_modules/@mui/icons-material/esm",
      ),
    };
    return config;
  },
};

module.exports = nextConfig;
