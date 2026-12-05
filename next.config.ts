import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Synthetic previews never need a visitor's real location or a permission prompt.
  async headers() {
    return process.env.DEMO_MODE === 'true' ? [{
      source: '/:path*', headers: [{ key: 'Permissions-Policy', value: 'geolocation=()' }],
    }] : [];
  },
  // Keep the Node SMTP transport as one module instance (also used by staging capture).
  serverExternalPackages: ["nodemailer"],
  allowedDevOrigins: [
    "localhost:3000",
    "192.168.1.13:3000"
  ]
};

export default nextConfig;
