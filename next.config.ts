import { withPayload } from '@payloadcms/next/withPayload'
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare'
import type { NextConfig } from 'next'

// Initialize Worker bindings for native client routes and Payload during Next.js development.
initOpenNextCloudflareForDev({ remoteBindings: false })

const nextConfig: NextConfig = {
  // Integration tests start `next dev`; keep it from writing AGENTS.md.
  agentRules: false,
  // Next.js 16.5 also appends upgrade reminders to AGENTS.md on `next dev` and `next build`.
  // AGENTS.md is maintained by hand here, so keep the CLI from rewriting it.
  experimental: { agentUpgrade: false },
  // OpenNext packages the traced standalone server into the Worker bundle.
  output: 'standalone',
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  // Packages with Cloudflare Workers (workerd) specific code
  // Read more: https://opennext.js.org/cloudflare/howtos/workerd
  serverExternalPackages: ['jose', 'pg-cloudflare'],

  // Your Next.js config here
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
