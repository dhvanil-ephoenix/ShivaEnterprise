// PM2 process definition for the Shiva Enterprise backend (NestJS GraphQL API).
// Ports 3000, 3001, 4000, 8000, and 8080 are already taken on this server, so
// this runs on 4100 instead.
//
// Build first — this file only runs the already-built output:
//   pnpm install
//   pnpm run build
//
// Then, from this directory:
//   pm2 start ecosystem.config.cjs
//   pm2 save
//
// Secrets (DATABASE_URL, JWT_SECRET, CLOUDINARY_*, ADMIN_ORIGIN, etc.) stay in
// .env — Nest's ConfigModule loads it from `cwd` the same way it does in dev,
// so nothing sensitive needs to live in this file. ADMIN_ORIGIN in .env must
// point at wherever the admin panel actually runs (see admin/ecosystem.config.js).
// .cjs extension: this package is "type": "module", but PM2 ecosystem files use
// CommonJS `module.exports` — .cjs forces that regardless of the package type.

module.exports = {
  apps: [
    {
      name: 'shiva-backend',
      script: 'dist/main.js',
      watch: false,
      instances: 1,
      exec_mode: 'cluster',
      autorestart: true,
      env: {
        NODE_ENV: 'production',
        PORT: process.env.PORT || 4100
      }
    }
  ]
};
