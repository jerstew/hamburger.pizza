/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Static HTML export for GitHub Pages; there is no Next.js server at runtime.
  output: 'export',
  images: { unoptimized: true },
}

module.exports = nextConfig
