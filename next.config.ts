import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  // outputFileTracingRoot: path.resolve(__dirname, '../../'),
  /* config options here */
  allowedDevOrigins: ['*.dev.coze.site'],
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lf-coze-web-cdn.coze.cn',
        pathname: '/**',
      },
    ],
  },
  // 空的 Turbopack 配置，避免构建错误
  turbopack: {},
  
  // 配置 webpack，排除问题模块
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // 在客户端，排除 coze-coding-dev-sdk 和相关依赖
      config.externals = config.externals || [];
      config.externals.push({
        'coze-coding-dev-sdk': 'commonjs coze-coding-dev-sdk',
      });
    }
    return config;
  },
};

export default nextConfig;
