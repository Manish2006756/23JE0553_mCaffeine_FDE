/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
  serverComponentsExternalPackages: ['pdf-parse'],
},
  async rewrites() {
    return [
      {
        source: '/health',
        destination: '/api/health',
      },
    ];
  },
};

export default nextConfig;
