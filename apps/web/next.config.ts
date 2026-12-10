import type { NextConfig } from 'next';
const config:NextConfig={experimental:{proxyClientMaxBodySize:'25mb'},async rewrites(){return [{source:'/api/:path*',destination:`${process.env.API_INTERNAL_URL||'http://localhost:4000'}/:path*`}]}};
export default config;
