// PM2 process definition for the Shiva Enterprise admin panel (Next.js).
// Ports 3000, 3001, 4000, 8000, and 8080 are already taken on this server, so
// this runs on 3100 instead.
//
// Build first — this file only runs the already-built output. NEXT_PUBLIC_*
// vars are baked in at build time, not runtime, so set NEXT_PUBLIC_API_URL to
// wherever the backend is actually reachable (e.g. the real domain, not just
// localhost:4100, if this sits behind a reverse proxy) before building:
//   pnpm install
//   NEXT_PUBLIC_API_URL=http://localhost:4100 pnpm run build
//
// Then, from this directory:
//   pm2 start ecosystem.config.js
//   pm2 save
//
// Other secrets/config stay in .env.local — Next.js loads it from this
// directory the same way it does in dev, so nothing sensitive needs to live
// in this file.

module.exports = {
  apps: [
    {
      name: 'shiva-admin',
      script: 'node_modules/next/dist/bin/next',
      args: 'start',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: process.env.PORT || 3100
      },
      error_file: './logs/error.log',
      out_file: './logs/out.log',
      time: true
    }
  ]
};
