const githubPages = process.env.GITHUB_PAGES === 'true';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets a phone on the same Wi-Fi load the dev server.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*', '*.local'],
  ...(githubPages && {
    output: 'export',
    basePath: '/melc148-study',
    trailingSlash: true,
  }),
};

export default nextConfig;
