import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // No output: 'export' — Server Components need filesystem access to read CSVs
  // Future: uncomment to allow Kakao CDN image thumbnails
  // images: { domains: ['t1.kakaocdn.net'] },
};

export default nextConfig;
