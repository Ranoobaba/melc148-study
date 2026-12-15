const githubPages = process.env.GITHUB_PAGES === 'true';
const basePath = githubPages ? '/melc148-study' : '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets a phone on the same Wi-Fi load the dev server.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*', '*.local'],
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...(githubPages && {
    output: 'export',
    basePath,
    trailingSlash: true,
  }),
};

export default nextConfig;
