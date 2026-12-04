# VasakOS Forum - Frontend

Frontend for the VasakOS Forum, built with Vue 3, TypeScript, Vite, Pinia, and Tailwind CSS.

## Tech Stack

- **Framework**: Vue 3 (Composition API, `<script setup>`)
- **Language**: TypeScript
- **Build**: Vite
- **State**: Pinia
- **Styling**: Tailwind CSS + CSS Variables (VasakOS design system)
- **HTTP**: Axios
- **Real-time**: WebSocket (Phase 10)
- **Icons**: Heroicons / SVG inline

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm (recommended) or npm

### Development Setup

```bash
# Install dependencies
pnpm install

# Copy environment
cp .env.example .env.local
# Edit .env.local if needed

# Start dev server
pnpm dev
```

Server starts at `http://localhost:5173`

### Environment Variables

See `.env.example` for all options. Key variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:3066/api` |
| `VITE_WS_URL` | WebSocket base URL (ws:// or wss://) | `ws://localhost:3000` |
| `VITE_WS_PATH` | WebSocket endpoint path | `/api/ws` |
| `VITE_WS_RECONNECT_INTERVAL` | Reconnect interval (ms) | `5000` |
| `VITE_WS_HEARTBEAT_INTERVAL` | Heartbeat interval (ms) | `30000` |
| `VITE_APP_NAME` | App name | `VasakOS Forum` |
| `VITE_APP_ENV` | Environment | `development` |

### Build for Production

```bash
pnpm build
```

Output in `dist/` - ready for static hosting (nginx, Cloudflare Pages, Vercel, etc.)

### Preview Production Build

```bash
pnpm preview
```

## WebSocket (Real-time)

The frontend includes a WebSocket client (`src/composables/useWebSocket.ts`) for real-time updates:

- **Auto-connect** on authentication
- **Auto-reconnect** with exponential backoff
- **Heartbeat** (ping/pong) every 30s
- **Subscriptions**: Notifications, thread posts, reactions

### Usage

```typescript
import { getWebSocket } from '@/composables/useWebSocket'

const ws = getWebSocket()

// Start auto-connect (call once on app init)
ws.startAutoConnect()

// Subscribe to a thread
ws.subscribeThread('thread-uuid')

// Listen for notifications
const unsub = ws.on('Notification', (data) => {
  console.log('New notification:', data.notification)
})

// Cleanup
onUnmounted(() => unsub())
```

### NotificationBell Integration

The `NotificationBell` component (`src/components/NotificationBell.vue`) automatically:
- Connects WebSocket on auth
- Listens for `Notification` and `NotificationSummary` events
- Updates badge count in real-time
- Prepends new notifications to the list

## Project Structure

```
src/
├── api/
│   ├── client.ts          # Axios instance with interceptors
│   └── endpoints.ts       # Typed API endpoints
├── components/            # Reusable UI components
│   ├── AppHeader.vue
│   ├── AppFooter.vue
│   ├── NotificationBell.vue
│   ├── ReactionButtons.vue
│   ├── ThreadWatchButton.vue
│   ├── UserWatchButton.vue
│   └── MentionsAutocomplete.vue
├── composables/
│   └── useWebSocket.ts    # WebSocket client
├── stores/
│   └── auth.ts            # Pinia auth store
├── types/
│   └── index.ts           # TypeScript types
├── utils/
│   ├── date.ts            # Date formatting
│   └── markdown.ts        # Markdown rendering
├── views/                 # Page components
│   ├── ForumView.vue
│   ├── CategoryView.vue
│   ├── ThreadView.vue
│   ├── CreateThreadView.vue
│   ├── ProfileView.vue
│   ├── AdminView.vue
│   ├── SearchView.vue
│   ├── LoginView.vue
│   └── RegisterView.vue
├── router/
│   └── index.ts           # Vue Router
├── style.css              # Global styles + Tailwind + CSS Variables
├── main.ts                # App entry
└── App.vue                # Root component
```

## Features

### Phase 1-3: Core Forum
- Categories, threads, posts
- Thread types: Discussion, Question, Poll, Article
- Thread prefixes
- Post voting (up/down)
- Mark as solution
- Mentions (@username)
- Reactions (like, love, useful, funny, disagree)
- Thread/User watches

### Phase 4: Real-time
- WebSocket backend
- Frontend WebSocket client
- Real-time notifications

### Phase 5: Search
- Full-text search with filters
- Search suggestions

### Phase 6: Polls
- Create polls in threads
- Vote with optional public votes
- Poll closing dates

### Phase 7: Admin Moderation
- Ban/suspend users
- Moderation logs
- Moderator notes

### Phase 8: Mobile/Responsive
- Touch targets (44px)
- Safe area insets
- Responsive tables/cards

### Phase 9: Performance
- Explicit API return types
- Optimized poll handling

### Phase 10: Real-time Notifications Frontend
- WebSocket integration
- Real-time notification updates

## Deployment

### Docker

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Static Hosting

Deploy `dist/` to:
- Cloudflare Pages
- Vercel
- Netlify
- GitHub Pages
- Any static hosting

### Nginx Config (for SPA + API proxy)

```nginx
server {
    listen 80;
    server_name foro.vasakos.org;
    root /usr/share/nginx/html;
    index index.html;

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy
    location /api/ {
        proxy_pass http://backend:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # WebSocket proxy
    location /api/ws {
        proxy_pass http://backend:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

## Testing

```bash
# Type checking
pnpm typecheck

# Lint
pnpm lint

# Unit tests (when added)
pnpm test
```

## Configuration

### Design System

Colors and spacing use CSS Variables defined in `src/style.css`:
- `--use-primary`, `--use-secondary` - Brand colors
- `--use-ui-background`, `--use-ui-surface` - Backgrounds
- `--use-text-main`, `--use-text-muted` - Text
- `--corner-radius` - Border radius
- `--transition-fast`, `--transition-normal` - Transitions

Theme switching via `.dark` class on `<html>` (handled by `tauri-plugin-config-manager` in desktop app).

### Tailwind

Tailwind config in `vite.config.ts` via `@theme` - maps CSS Variables to Tailwind utilities:
- `bg-primary`, `text-tx`, `border-line`, etc.

## License

MIT OR Apache-2.0