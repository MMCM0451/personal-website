import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{source:'/observatory/legacy',destination:'/observatory/library',permanent:false}]
  },
  async headers() {
    return [{source:'/observatory/:path*',headers:[{key:'Cache-Control',value:'private, no-store'},{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'X-Content-Type-Options',value:'nosniff'}]}]
  },
};

export default nextConfig;
