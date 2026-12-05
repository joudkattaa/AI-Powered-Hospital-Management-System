import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Keep the Node SMTP transport as one module instance (also used by staging capture).
  serverExternalPackages: ["nodemailer"],
  allowedDevOrigins: [
    "localhost:3000",
    "192.168.1.13:3000"
  ]
};

export default nextConfig;
