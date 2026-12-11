import type { NextConfig } from 'next';

const rootDir = process.cwd();

const nextConfig: NextConfig = {
  outputFileTracingRoot: rootDir,
  turbopack: {
    root: rootDir,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
