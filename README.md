# Transport ELD – Frontend

React web app for trip planning, route map, and daily log sheets (ELD).

## Language & runtime

- **Node.js:** 18+ (20 LTS recommended)
- **Package manager:** npm (or yarn/pnpm)

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the dev server**

   ```bash
   npm run dev
   ```

   App: `http://localhost:5173`  
   The dev server proxies `/api` to `http://127.0.0.1:8000` (start the backend first).

## Scripts

| Command         | Description              |
|----------------|--------------------------|
| `npm run dev`  | Start Vite dev server    |
| `npm run build`| Production build        |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint               |

## Main dependencies (versions)

| Package       | Version  |
|---------------|----------|
| React         | ^19.2.0  |
| React DOM     | ^19.2.0  |
| Vite          | ^7.3.1   |
| react-leaflet | ^5.0.0   |
| leaflet       | ^1.9.4   |
| axios         | ^1.13.5  |

## Environment (optional)

- `VITE_API_URL` – full API base URL (e.g. `http://127.0.0.1:8000`) if not using the Vite proxy.  
  Default: requests go to same origin and are proxied to the backend.

## Build for production

```bash
npm run build
```

Output is in `dist/`. Serve with any static host (e.g. Nginx, Vercel, Netlify).
