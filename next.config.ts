import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["http://192.168.137.210:3000"],
  experimental: {
    // Admin uploads go through a server action. Files are capped at 4 MB in
    // lib/admin/uploads.ts (Vercel rejects bodies over 4.5 MB anyway).
    serverActions: { bodySizeLimit: "5mb" },
  },
};

export default nextConfig;
