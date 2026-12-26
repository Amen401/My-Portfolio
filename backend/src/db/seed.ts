import bcrypt from 'bcryptjs';
import { pool, closePool } from '../config/db.js';
import { env } from '../config/env.js';

const force = process.argv.includes('--force');

async function seed() {
  const adminEmail = env.ADMIN_EMAIL.trim();
  const adminPassword = env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword || adminPassword.length < 8) {
    console.error(
      'Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in backend/.env before running seed.',
    );
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    const existing = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM profiles');
    const profileCount = Number(existing.rows[0]?.count ?? 0);

    if (profileCount > 0 && !force) {
      console.log('Database already contains a profile. Skipping profile overwrite (pass --force to replace).');
    }

    await client.query('BEGIN');
    try {
      // 1. Owner profile & credentials
      if (profileCount === 0 || force) {
        if (force) {
          await client.query('DELETE FROM profiles');
        }
        const passwordHash = await bcrypt.hash(adminPassword, 12);
        await client.query(
          `INSERT INTO profiles
             (full_name, profession, description, bio, profile_pic, cv_url, contact_email,
              linkedin, telegram, github, website, address, phone, years_of_experience, username, password_hash)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
          [
            env.ADMIN_NAME || 'Pawlos Gelgelo',
            'Full-Stack Software Engineer',
            'Designing and engineering resilient web platforms, high-trust APIs, and crisp modern interfaces with TypeScript, React, Express, and PostgreSQL.',
            'I focus on pragmatic system architecture, predictable data models, and calm editorial UX. Over the past 4+ years I have shipped full-stack web applications, internal tooling, and clean developer platforms end to end.',
            '/media/portrait.jpg',
            'https://example.com/pawlos-gelgelo-cv.pdf',
            env.CONTACT_EMAIL || 'hello@pawlos.dev',
            'https://linkedin.com/in/pawlos-gelgelo',
            'https://t.me/pawlos_dev',
            'https://github.com/Amen401',
            'https://pawlos.dev',
            'Addis Ababa, Ethiopia',
            '+251 911 000 000',
            '4+',
            adminEmail,
            passwordHash,
          ],
        );
        console.log('Seeded owner profile.');
      }

      // 2. Tech logos (only when empty or --force)
      const techCount = Number(
        (await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM tech_logos')).rows[0]?.count ?? 0,
      );
      if (techCount === 0 || force) {
        if (force) await client.query('DELETE FROM tech_logos');
        const starterTech: Array<[string, string]> = [
          ['TypeScript', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg'],
          ['React', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg'],
          ['Tailwind CSS', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/tailwindcss/tailwindcss-original.svg'],
          ['Vite', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vitejs/vitejs-original.svg'],
          ['Node.js', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nodejs/nodejs-original.svg'],
          ['Express', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/express/express-original.svg'],
          ['PostgreSQL', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/postgresql/postgresql-original.svg'],
          ['Docker', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/docker/docker-original.svg'],
          ['Git', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/git/git-original.svg'],
          ['Redis', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/redis/redis-original.svg'],
          ['Vitest', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vitest/vitest-original.svg'],
          ['Linux', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/linux/linux-original.svg'],
        ];
        for (const [name, logoUrl] of starterTech) {
          await client.query(
            'INSERT INTO tech_logos (name, logo_url) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING',
            [name, logoUrl],
          );
        }
        console.log(`Seeded ${starterTech.length} tech logos.`);
      }

      // 3. Projects & detailed case studies (only when empty or --force)
      const projectCount = Number(
        (await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM projects')).rows[0]?.count ?? 0,
      );
      if (projectCount === 0 || force) {
        if (force) await client.query('DELETE FROM projects');
        const starterProjects = [
          {
            title: 'Distributed Order & Inventory API',
            description:
              'High-trust commerce backend enforcing transactional stock reservations, idempotent webhooks, and sub-50ms indexed PostgreSQL reads.',
            status: 'Completed',
            techStack: ['TypeScript', 'Express', 'PostgreSQL', 'Redis', 'Docker'],
            githubLink: 'https://github.com/Amen401/commerce-order-api',
            liveLink: 'https://commerce-api.demo.dev',
            imageUrl: '/media/project-commerce.jpg',
            problem:
              'High-traffic checkout bursts caused race conditions, oversold inventory rows, and silent webhook retry duplicates across legacy REST endpoints.',
            solution:
              'Re-architected order placement around explicit PostgreSQL row-level transactions (SELECT ... FOR UPDATE), idempotency keys cached in Redis, and Zod allow-listed request schemas behind Express 5.',
            features: [
              'Zero oversell guarantee using atomic PostgreSQL transactions and advisory locks',
              'Idempotent payment webhook ingestion with deterministic replay protection',
              'Structured audit logging, Helmet hardening, and per-endpoint rate limiting',
              'Automated Vitest + Supertest integration coverage across failure modes',
            ],
          },
          {
            title: 'Pulse Ops Analytics Workspace',
            description:
              'Keyboard-first observability dashboard for tracking service latency, deployment health, and incident triage across distributed environments.',
            status: 'Completed',
            techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'PostgreSQL'],
            githubLink: 'https://github.com/Amen401/pulse-ops-workspace',
            liveLink: 'https://pulse-ops.demo.dev',
            imageUrl: '/media/project-workspace.jpg',
            problem:
              'Engineering teams jumped between fragmented log tools and heavy dashboards that stalled during high-severity production incidents.',
            solution:
              'Designed a calm high-contrast React 19 interface with pre-aggregated PostgreSQL materialized views, debounced filtering, and instant keyboard navigation.',
            features: [
              'Sub-second filtering across services, status tiers, and local timezone date windows',
              'Obsidian dark and Gallery Paper light themes with WCAG AA+ verified contrast',
              'Live incident summary cards with graceful degraded/offline retry states',
              'Responsive drawer navigation built for both desktop war rooms and mobile on-call',
            ],
          },
          {
            title: 'SchemaSync CLI',
            description:
              'Lightweight developer utility for deterministic local PostgreSQL schema diffing, migration verification, and dry-run safety reports.',
            status: 'In Progress',
            techStack: ['TypeScript', 'Node.js', 'PostgreSQL', 'Vitest'],
            githubLink: 'https://github.com/Amen401/schemasync-cli',
            liveLink: '',
            imageUrl: '/media/project-cli.jpg',
            problem:
              'Teams frequently caught destructive column drops or drifting local indexes only after CI pipelines or staging deploys failed.',
            solution:
              'Built a zero-dependency AST-driven schema inspector that compares migration graphs against live pg_catalog metadata before applying a single statement.',
            features: [
              'Flags destructive ALTER/DROP operations with explicit approval prompts',
              'Human-readable side-by-side diffs plus JSON output for GitHub Actions',
              'Rollback script verification inside isolated temporary PostgreSQL schemas',
            ],
          },
          {
            title: 'Foundations UI Token System',
            description:
              'Accessible component architecture and CSS-first Tailwind v4 design token package powering dual-theme editorial web applications.',
            status: 'Completed',
            techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Vite'],
            githubLink: 'https://github.com/Amen401/foundations-ui',
            liveLink: 'https://foundations-ui.demo.dev',
            imageUrl: '/media/project-design-system.jpg',
            problem:
              'Multiple product repos duplicated modals, buttons, forms, and dark-mode overrides, leading to drift and inconsistent accessibility.',
            solution:
              'Consolidated typography, hairline borders, surface elevation, and reduced-motion-safe primitives into a lightweight, zero-bloat token kit.',
            features: [
              'CSS-first Tailwind v4 custom variants with zero FOUC color-scheme sync',
              'Keyboard-accessible Dialog, ConfirmDialog, Toast, and tabbed Settings patterns',
              'Verified contrast tokens achieving 100 Lighthouse Accessibility scores',
            ],
          },
          {
            title: 'Multi-Tenant Auth Gateway',
            description:
              'Centralized authentication service issuing short-lived signed JWTs with refresh rotation, bcrypt credential verification, and brute-force defense.',
            status: 'Completed',
            techStack: ['Node.js', 'Express', 'PostgreSQL', 'Redis'],
            githubLink: 'https://github.com/Amen401/auth-gateway',
            liveLink: '',
            imageUrl: '',
            problem:
              'Internal tools implemented inconsistent session handling, weak password rules, and unthrottled login routes.',
            solution:
              'Built a unified Express 5 gateway enforcing strict input validation, bcrypt cost-12 hashing, per-IP rate limits, and isolated admin credential scopes.',
            features: [
              'Short-lived JWT tokens with automatic expiration handling and audit trails',
              'Strict allow-listed DTO responses ensuring password hashes never leave DB layer',
              'Zero-downtime secret rotation design with explicit startup env validation',
            ],
          },
          {
            title: 'Local-First Notes Sync Engine',
            description:
              'Offline-capable engineering notebook exploring CRDT conflict resolution and background synchronization to PostgreSQL.',
            status: 'Planned',
            techStack: ['TypeScript', 'React', 'PostgreSQL', 'Docker'],
            githubLink: '',
            liveLink: '',
            imageUrl: '',
            problem:
              'Cloud note apps degrade sharply on spotty connections and lock developer knowledge inside proprietary formats.',
            solution:
              'Designing a markdown-first browser client backed by IndexedDB and incremental PostgreSQL delta sync endpoints.',
            features: [
              'Instant offline edits with deterministic merge conflict resolution',
              'Plain markdown export and full-text PostgreSQL GIN search indexing',
            ],
          },
        ];

        for (const proj of starterProjects) {
          await client.query(
            `INSERT INTO projects
               (title, description, status, tech_stack, github_link, live_link, image_url, problem, solution, features)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
              proj.title,
              proj.description,
              proj.status,
              proj.techStack,
              proj.githubLink || null,
              proj.liveLink || null,
              proj.imageUrl || null,
              proj.problem || null,
              proj.solution || null,
              proj.features,
            ],
          );
        }
        console.log(`Seeded ${starterProjects.length} projects.`);
      }

      // 4. Realistic inbox messages spanning Unread / Read / Replied / Ignored
      const messageCount = Number(
        (await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM messages')).rows[0]?.count ?? 0,
      );
      if (messageCount === 0 || force) {
        if (force) await client.query('DELETE FROM messages');
        const starterMessages = [
          {
            name: 'Elena Vance',
            email: 'elena.vance@northstar.io',
            message:
              'Hi Pawlos, we loved your Distributed Order API case study. We are hiring a Senior Full-Stack Engineer (TypeScript + PostgreSQL) for our remote core platform team. Would you be open to a 30-minute intro chat next week?',
            isRead: false,
            isIgnored: false,
            repliedAt: null,
            replyText: null,
            daysAgo: 0,
          },
          {
            name: 'Samuel Kebede',
            email: 'samuel@fintechlab.et',
            message:
              'Hello Pawlos — we are rebuilding our merchant analytics dashboard and need help with architecture review and React performance tuning. Are you available for a short advisory engagement this quarter?',
            isRead: false,
            isIgnored: false,
            repliedAt: null,
            replyText: null,
            daysAgo: 1,
          },
          {
            name: 'Maya Lin',
            email: 'maya.lin@studioframe.co',
            message:
              'The dark/light design token system on your portfolio looks super clean. Quick question: are you planning to open-source the Tailwind v4 token structure?',
            isRead: true,
            isIgnored: false,
            repliedAt: null,
            replyText: null,
            daysAgo: 3,
          },
          {
            name: 'David Okonkwo',
            email: 'david@cloudbridge.dev',
            message:
              'Great meeting you at the developer meetup! As promised, here is my email so we can share notes on Express 5 migrations and PostgreSQL indexing strategies.',
            isRead: true,
            isIgnored: false,
            repliedAt: new Date(Date.now() - 4 * 86400_000),
            replyText:
              'Thanks for reaching out, David! Great meeting you too. Happy to swap notes on our pg_stat_statements queries anytime — let us catch up next Tuesday.',
            daysAgo: 5,
          },
          {
            name: 'Hannah Bergstrom',
            email: 'hannah@nordicproduct.se',
            message:
              'We noticed your SchemaSync CLI project and would love to test an early build against our staging Postgres migrations.',
            isRead: true,
            isIgnored: false,
            repliedAt: new Date(Date.now() - 8 * 86400_000),
            replyText:
              'Hi Hannah, appreciate the interest! I am wrapping up rollback verification right now and will send you a test release link as soon as it is tagged.',
            daysAgo: 9,
          },
          {
            name: 'Promo Bot',
            email: 'deals@seo-boost-spam.invalid',
            message:
              'Buy 10,000 backlinks today for instant #1 search ranking! Limited time offer.',
            isRead: false,
            isIgnored: true,
            repliedAt: null,
            replyText: null,
            daysAgo: 12,
          },
        ];

        for (const msg of starterMessages) {
          const createdAt = new Date(Date.now() - msg.daysAgo * 86400_000);
          await client.query(
            `INSERT INTO messages (name, email, message, is_read, is_ignored, replied_at, reply_text, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              msg.name,
              msg.email,
              msg.message,
              msg.isRead,
              msg.isIgnored,
              msg.repliedAt,
              msg.replyText,
              createdAt,
            ],
          );
        }
        console.log(`Seeded ${starterMessages.length} inbox messages.`);
      }

      await client.query('COMMIT');
      console.log('Seed complete.');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  } finally {
    client.release();
    await closePool();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
