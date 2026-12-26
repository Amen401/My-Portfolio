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
      // 1. Owner profile & credentials (Pawlos Gelgelo)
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
            'Pawlos Gelgelo',
            'Full-Stack Developer & Software Engineer',
            'Full-Stack Developer and Software Engineer specializing in backend engineering, RESTful API development, scalable web applications, database architecture, and AI integration. Experienced in building reliable software solutions using modern technologies, with a strong focus on clean architecture, security, performance, and maintainability.',
            'I am a Software Engineering graduate from Wolkite University (2026) currently working as a Backend Developer at PrimeCare Systems (June 2026 – Present), developing enterprise healthcare management services using C#, ASP.NET Core, Entity Framework, and Microsoft SQL Server. My broader technical expertise spans React, Next.js, TypeScript, Python, FastAPI, PostgreSQL, and SQLite, with a strong interest in AI integration and practical software engineering.',
            'https://res.cloudinary.com/dygqqjpd2/image/upload/v1779032499/IMG_4451_jxhjor.jpg',
            '/Pawlos-Gelgelo-Resume.pdf',
            'PawlosGelgelo@gmail.com',
            'https://linkedin.com/in/pawlos-gelgelo-0a5823361',
            null,
            'https://github.com/Amen401',
            null,
            'Ethiopia',
            '+251 921 886 798',
            '1+',
            adminEmail,
            passwordHash,
          ],
        );
        console.log('Seeded owner profile.');
      }

      // 2. Tech logos (21 verified Devicon SVGs matching Pawlos Gelgelo's real skills)
      const techCount = Number(
        (await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM tech_logos')).rows[0]?.count ?? 0,
      );
      if (techCount === 0 || force) {
        if (force) await client.query('DELETE FROM tech_logos');
        const techLogos: Array<[string, string]> = [
          ['C#', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/csharp/csharp-original.svg'],
          ['JavaScript', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg'],
          ['TypeScript', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg'],
          ['Python', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/python/python-original.svg'],
          ['Java', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/java/java-original.svg'],
          ['React.js', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg'],
          ['Next.js', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nextjs/nextjs-original.svg'],
          ['HTML5', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg'],
          ['CSS3', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg'],
          ['ASP.NET Core', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/dotnetcore/dotnetcore-original.svg'],
          ['FastAPI', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/fastapi/fastapi-original.svg'],
          ['Prisma', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/prisma/prisma-original.svg'],
          ['SQL Server', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/microsoftsqlserver/microsoftsqlserver-original.svg'],
          ['PostgreSQL', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/postgresql/postgresql-original.svg'],
          ['SQLite', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/sqlite/sqlite-original.svg'],
          ['Electron', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/electron/electron-original.svg'],
          ['Git', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/git/git-original.svg'],
          ['GitHub', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/github/github-original.svg'],
          ['Visual Studio', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/visualstudio/visualstudio-original.svg'],
          ['VS Code', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vscode/vscode-original.svg'],
          ['Vercel', 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vercel/vercel-original.svg'],
        ];
        for (const [name, logoUrl] of techLogos) {
          await client.query(
            'INSERT INTO tech_logos (name, logo_url) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING',
            [name, logoUrl],
          );
        }
        console.log(`Seeded ${techLogos.length} tech logos.`);
      }

      // 3. Real portfolio projects (zero fabricated URLs)
      const projectCount = Number(
        (await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM projects')).rows[0]?.count ?? 0,
      );
      if (projectCount === 0 || force) {
        if (force) await client.query('DELETE FROM projects');
        const realProjects = [
          {
            title: 'AI-Based Transcriber Software',
            description:
              'Web-based speech-to-text application featuring a responsive React frontend and Python FastAPI backend integrated with the Hahu Amharic AI model.',
            status: 'Completed',
            techStack: ['React', 'Python', 'FastAPI', 'Hahu Amharic Model'],
            githubLink: null,
            liveLink: null,
            imageUrl: null,
            problem:
              'Transcribing Amharic audio accurately requires specialized language models and an accessible web workflow for everyday users.',
            solution:
              'Built a full-stack web application connecting a responsive React frontend to a Python FastAPI backend serving the Hahu Amharic AI model over RESTful API endpoints.',
            features: [
              'Responsive React web interface for uploading and submitting audio input',
              'Python FastAPI RESTful backend processing audio requests cleanly',
              'Hahu Amharic AI model integration generating Amharic speech-to-text output',
            ],
          },
          {
            title: 'Church Management System',
            description:
              'Database-driven web platform designed to streamline church information management, member records, and administrative workflows.',
            status: 'Completed',
            techStack: ['Next.js', 'Prisma', 'PostgreSQL'],
            githubLink: null,
            liveLink: null,
            imageUrl: null,
            problem:
              'Managing member records and day-to-day church administration manually leads to fragmented data and slow lookups.',
            solution:
              'Developed a structured Next.js platform backed by normalized relational models in PostgreSQL and type-safe queries via Prisma ORM.',
            features: [
              'Organized relational schema for member records and church administration',
              'Type-safe data access layer built with Prisma ORM and PostgreSQL',
              'Maintainable Next.js architecture with clean, user-friendly interfaces',
            ],
          },
          {
            title: 'Daily Anchor',
            description:
              'Local-first cross-platform desktop application built with Electron and SQLite for structured daily workflow and productivity management.',
            status: 'Completed',
            techStack: ['Electron', 'SQLite'],
            githubLink: null,
            liveLink: null,
            imageUrl: null,
            problem:
              'Everyday productivity workflows benefit from fast, reliable local tools that work seamlessly offline without cloud dependency.',
            solution:
              'Engineered a cross-platform Electron desktop app backed by offline-capable SQLite relational persistence for responsive performance.',
            features: [
              'Cross-platform local-first desktop experience powered by Electron',
              'Offline-capable relational storage with SQLite for fast persistence',
              'Structured daily workflow and productivity tracking',
            ],
          },
        ];

        for (const proj of realProjects) {
          await client.query(
            `INSERT INTO projects
               (title, description, status, tech_stack, github_link, live_link, image_url, problem, solution, features)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
              proj.title,
              proj.description,
              proj.status,
              proj.techStack,
              proj.githubLink,
              proj.liveLink,
              proj.imageUrl,
              proj.problem,
              proj.solution,
              proj.features,
            ],
          );
        }
        console.log(`Seeded ${realProjects.length} projects.`);
      }

      // 4. Messages left clean (zero fabricated inbox messages)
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
