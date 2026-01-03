import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    'picorules-compiler-js-core',
    'picorules-compiler-js-eadv-mocker',
    'picorules-compiler-js-db-manager',
  ],
};

export default nextConfig;
