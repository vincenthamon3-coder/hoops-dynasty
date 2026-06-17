# 🏀 Hoops Dynasty Manager

A basketball franchise management simulation game built with Next.js 16, TypeScript, Prisma, and Tailwind CSS. Take control of any of 30 teams and build a multi-season dynasty through trades, draft, free agency, and playoffs.

![Hoops Dynasty Manager](public/icon-512.png)

## ✨ Features

- **30 franchises** with realistic rosters (390+ players)
- **Multi-season dynasty** with player development and aging
- **Trade Center** with AI that evaluates offers
- **Draft system** with 60 prospects per year
- **Free Agency** with negotiable contracts
- **Box Scores** with detailed player stats (FG%, 3PT%, etc.)
- **League Leaders** in PPG, RPG, APG, SPG, BPG
- **Annual Awards**: MVP, DPOY, ROY, 6th Man, Finals MVP
- **Power Rankings**: weekly 1-30 rankings
- **Playoffs**: 4 rounds, best-of-7 series

## 🚀 Quick Start (Local Development)

```bash
# Install dependencies
bun install

# Initialize database
bun run db:push

# Seed with teams and players
bun run scripts/seed.ts

# Start dev server
bun run dev
```

Open http://localhost:3000 in your browser.

## 📦 Deploy to Production

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for the complete guide to:
1. Deploy to Vercel (free)
2. Set up Turso database (free)
3. Build the Android TWA app
4. Publish on Google Play Store ($25 one-time)

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Database | SQLite (local) / Turso (production) |
| ORM | Prisma 6 |
| UI | shadcn/ui + Tailwind CSS 4 |
| State | Zustand |
| Icons | Lucide React |
| Mobile | TWA (Trusted Web Activity) via Bubblewrap |

## 📁 Project Structure

```
src/
├── app/
│   ├── api/game/          # API routes (game state, simulate, trade, draft...)
│   └── page.tsx           # Main page (dynasty app)
├── components/
│   ├── game/              # Game UI components
│   └── ui/                # shadcn/ui components
└── lib/
    ├── nba/               # Team/player data (renamed to avoid trademarks)
    └── game/              # Game engine, API helpers, store

prisma/
└── schema.prisma          # Database schema

scripts/
├── seed.ts                # Database seeding
├── generate-icons.ts      # PWA icon generation
└── build-twa.sh           # Android TWA build script
```

## ⚖️ Legal Notice

This is a **fictional basketball simulation**. To avoid trademark issues:

- Team nicknames are invented (e.g., "Boston Shamrocks", "LA Crowns")
- Player names are phonetically modified (e.g., "LeBron James" → "L. Jameson")
- No NBA, 2K Games, or player likeness trademarks are used

See `src/lib/nba/name-transformer.ts` for the transformation logic.

## 📄 License

MIT — feel free to fork, modify, and publish your own version.

## 🤝 Contributing

Pull requests welcome! Please open an issue first to discuss what you'd like to change.
