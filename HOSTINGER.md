# Deploy on Hostinger (Node.js web app + MariaDB)

1. hPanel > Databases: create a database. Note name, user, password.
2. Copy data from Neon (once, from your PC). Stop admin edits first.
   - hPanel > Remote MySQL: allow your IP. Copy the MySQL hostname shown there.
   - In `.env.local`:
     `DATABASE_URL=mysql://USER:PASSWORD@MYSQL_HOSTNAME:3306/DBNAME`
     `NEON_DATABASE_URL=postgresql://...`
   - `npm ci && npm run db:setup && npm run db:migrate-from-neon`
   - Remove the Remote MySQL entry and `NEON_DATABASE_URL` afterwards.
3. Add the Node.js web app (GitHub import or zip). Framework Next.js, Node 22, build `npm run build`.
4. Environment variables:
   - `DATABASE_URL=mysql://USER:PASSWORD@127.0.0.1:3306/DBNAME` (not `localhost`; encode `@` as `%40`, `#` as `%23`)
   - `BETTER_AUTH_SECRET` (keep the current one)
   - `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` = `https://yourdomain`
   - `ADMIN_EMAIL`, plus the optional keys from `.env.example` that you use now
5. Deploy. The build creates any missing tables (or import `schema.sql` in phpMyAdmin).
6. Test: admin login, publish a post, upload an image, contact form.

No existing data to copy? Skip step 2, set `ADMIN_SETUP_TOKEN`, create the admin account, then remove it.
