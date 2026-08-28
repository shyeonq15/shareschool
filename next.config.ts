import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Default 1MB is too small for up to 4 share-post photos in one
      // multipart Server Action submission (T10).
      bodySizeLimit: "15mb",
    },
  },
};

export default nextConfig;
