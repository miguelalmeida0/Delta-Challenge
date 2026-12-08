import type { NextConfig } from 'next';
const config: NextConfig = { poweredByHeader: false, outputFileTracingIncludes: {'/api/search':['./data/network.json'],'/':['./data/network.json']}, devIndicators: false, turbopack: { root: process.cwd() } };
export default config;
