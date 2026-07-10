# Clipline — Full-Stack SaaS Video Editing Platform

A comprehensive, full-stack browser-based video editing platform built with Next.js. Features include video editing, project management, subscription billing, admin panel, team collaboration, and cloud storage.

The editor has been rebuilt into a full multi-track, multi-media-type timeline editor (route `/editor/[id]`, also reachable from the dashboard). It supports video/image/audio/GIF/SVG/text/shape/sticker/caption clips with transforms, keyframe animation, entrance/exit animations, CSS filters, effects, audio controls, transitions, an inspector panel, stock library, social/aspect presets, and WebM/MP4/MOV/GIF export at up to 4K with selectable FPS/bitrate and watermark.

![Clipline](public/placeholder.jpg)

## ✨ Features Implemented

### 🎬 Core Video Editing
- **Video Trimming** — Drag trim handles on the timeline
- **Clip Splitting** — Split clips at playhead position
- **Timeline Editor** — Multi-track timeline with drag & drop
- **Real-time Preview** — Play back edited timeline with audio
- **Zoom Timeline** — Precision editing with zoom controls
- **Keyboard Shortcuts** — Space (play/pause), S (split), Home/End (jump)
- **Export to WebM** — Full browser-based render engine

### 🎥 Media Management
- **Upload videos, images, audio, GIFs, SVG** — Drag & drop upload
- **Asset library** — Organized by type with folder management
- **Cloud storage** — Database-backed asset storage

### 🏗️ Project Management
- **Dashboard** — Overview of all projects with stats
- **Project CRUD** — Create, rename, favorite, archive, delete
- **Project folders** — Organize projects into folders
- **Templates** — Pre-made templates (Intros, Outros, Social Media)
- **Template browser** — Search & filter templates by category

### 🔐 Authentication & User System
- **Email/Password Auth** — Custom JWT-based auth system
- **Registration & Login** — Secure password hashing (bcrypt)
- **Profile Management** — Update name, avatar
- **Session Management** — HTTP-only cookies with 7-day expiry
- **Admin/User roles** — Role-based access control

### 💳 Subscription & Billing
- **3 Tiers** — Free, Pro ($14.99/mo), Enterprise ($49.99/mo)
- **Feature-based plans** — Storage limits, project limits, export quality
- **Monthly/Yearly billing** — 20% yearly discount
- **Plan comparison** — Interactive pricing page
- **Subscription management** — Upgrade/downgrade subscriptions

### 👑 Admin Panel
- **Analytics Dashboard** — Total users, projects, exports, storage
- **User Management** — View users, toggle admin roles
- **Plan Distribution** — See subscription breakdown
- **Recent activity** — Latest users and projects
- **Audit Logs** — Track all admin actions

### 🔔 Notifications
- **Real-time notifications** — Export completion, upload complete
- **Unread count** — Badge indicator
- **Mark as read** — Individual or bulk read

### ⚙️ Settings & Preferences
- **Profile settings** — Name, email
- **Theme selection** — Dark/Light/System
- **Danger zone** — Account deletion
- **API key management** (database schema ready)

### 🎨 Animations (framer-motion)
- **Page transitions** — Fade, slide, scale animations
- **Micro-interactions** — Button hover/tap feedback
- **Staggered lists** — Sequential item animations
- **Spring physics** — Natural-feeling motion

### 📱 PWA Support
- **Manifest.json** — Installable as standalone app
- **Responsive layout** — Collapsible sidebar
- **Mobile-friendly** — Adaptive grid layouts

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or pnpm

### Installation
```bash
# Clone the repository
git clone <your-repo-url>
cd video-editor-website

# Install dependencies
npm install

# Copy environment file
cp .env.local.example .env.local

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 🏗️ Architecture

```
video-editor-website/
├── app/
│   ├── (dashboard)/         # Authenticated app layout
│   │   ├── dashboard/       # Project dashboard
│   │   ├── pricing/         # Subscription plans
│   │   ├── templates/       # Template browser
│   │   ├── settings/        # User settings
│   │   ├── admin/           # Admin panel
│   │   └── editor/[id]/     # Video editor
│   ├── api/                 # REST API routes
│   │   ├── auth/            # Login, register, logout, me
│   │   ├── projects/        # Project CRUD
│   │   ├── assets/          # File uploads
│   │   ├── templates/       # Template catalog
│   │   ├── exports/         # Export management
│   │   ├── plans/           # Subscription plans
│   │   ├── subscriptions/   # User subscriptions
│   │   ├── notifications/   # User notifications
│   │   ├── folders/         # Project folders
│   │   ├── settings/        # User settings
│   │   └── admin/           # Admin operations
│   └── auth/                # Auth pages (login, register)
├── components/
│   ├── layout/sidebar.tsx   # Collapsible sidebar navigation
│   ├── video-editor.tsx     # Main editor component
│   ├── media-panel.tsx      # Media library panel
│   ├── preview-player.tsx   # Video preview
│   ├── timeline.tsx         # Timeline editor
│   └── editor-toolbar.tsx   # Transport controls
├── lib/
│   ├── db.ts                # SQLite database + schema
│   ├── auth-utils.ts        # JWT auth, session, audit
│   ├── export.ts            # Video export engine
│   ├── types.ts             # TypeScript types
│   └── use-video-editor.ts  # Editor state hook
├── components/ui/           # UI primitives (shadcn/ui)
├── data/                    # SQLite database files
└── public/                  # Static assets
```

## 🛠️ Technology Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | [Next.js 16](https://nextjs.org/) (React 19) |
| **Database** | [SQLite](https://www.sqlite.org/) via [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) |
| **Auth** | Custom JWT with bcrypt password hashing |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) |
| **Animations** | [Framer Motion](https://www.framer.com/motion/) |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Video Export** | Canvas + MediaRecorder API |
| **PWA** | Web App Manifest |

## 📊 Database Schema

- **profiles** — User accounts with roles, storage limits
- **plans** — Subscription tiers (Free, Pro, Enterprise)
- **subscriptions** — User subscriptions with status tracking
- **projects** — Video projects with timeline data
- **folders** — Project organization folders
- **assets** — Uploaded media files
- **templates** — Pre-made video templates
- **exports** — Export history and status
- **notifications** — User notification system
- **comments** — Collaboration comments on projects
- **api_keys** — API key management
- **audit_logs** — Security audit trail

## 📄 License

MIT