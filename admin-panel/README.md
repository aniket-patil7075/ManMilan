# ManMilan Matrimony Admin Panel

Next.js (App Router + TypeScript + Tailwind CSS) operations dashboard for managing ManMilan Matrimony users, ID verification, matchmaking interests, safety reports, and system announcements.

## Setup

1. Ensure the Node.js backend (`../backend`) is running on `http://localhost:4000` (or configure `NEXT_PUBLIC_API_URL`).
2. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
3. Install dependencies and start dev server:
   ```bash
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000` and sign in with the seeded admin account:
   - Email: `admin@manmilan.app`
   - Password: `Admin@123`
