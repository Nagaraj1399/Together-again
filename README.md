# Together, Again

**Reconnect. Discover. Create Memories.**  
An AI-powered social connection and editorial memory-making web app built for **Merry Shipmas 2026 AI Hackathon (Open Build)**.

## Architecture Overview

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 (hash-based routing, responsive desktop top bar + mobile bottom tab bar).
- **Editorial Design System**:
  - Ivory canvas `#FAF8F2`, Forest Green `#254D3C`, Burgundy `#782F40`, Muted Gold `#C6A76B`, Soft Beige `#EDE6DA`, Charcoal `#252525`.
  - Paired typography: `Fraunces` (editorial display serif) + `DM Sans` (clean body sans).
- **Persistence Layer (`src/services/data/store.ts`)**:
  - Repository interface (`MemoryRepository`) backed by **IndexedDB** (`together_again_db`).
  - Stores all 13 entities: `guest_sessions`, `profiles`, `circles`, `circle_members`, `invitation_tokens`, `memories`, `memory_media`, `questions`, `answers`, `creations`, `activities`, `activity_requests`, `reports`.
  - Photos and voice notes are stored as real **`Blob` objects** inside IndexedDB and rendered via `URL.createObjectURL(blob)` (never public remote URLs).
  - Guest-first flow: no login, email, password, or OAuth screen. Generates a `crypto.randomUUID()` guest session and uses 32-hex-char `crypto.getRandomValues` invitation tokens at `#/join/<circleId>/<token>`.
- **Exporting**:
  - Posters, Greetings, and Award Certificates download as high-res **PNG** via `html-to-image`.
  - Stories and Yearbooks download as multi-page **PDF** via `jsPDF` (and PNG preview export).

## Nebius Token Factory

**Together, Again** runs its core generative hot path on open models via **Nebius Token Factory** using the official OpenAI-compatible SDK (`openai`) on the server (`server.ts`).

- **Base URL (`NEBIUS_BASE_URL`)**: `https://api.tokenfactory.nebius.com/v1`
- **Model ID (`NEBIUS_MODEL_ID`, fallback `NEBIUS_MODEL`)**: `zai-org/GLM-5.3-Flash`
- **API Key (`NEBIUS_API_KEY`)**: Set via server environment variables or AI Studio **Settings → Secrets**. When `NEBIUS_API_KEY` is configured, Nebius automatically becomes the default provider for the hot path.
- **Automatic Fallback**: If Nebius returns an error and `GEMINI_API_KEY` is set, the server automatically falls back to Gemini (`gemini-3.5-flash-lite` / `GEMINI_MODEL`) and reports which provider actually answered.
- **Live Server Telemetry**: Every real completion measures `latencyMs`, `promptTokens`, `completionTokens`, and `tokensPerSec` on the server and displays them via `<NebiusModelBadge />` (`model-id | 840 ms | 212 tok/s`). In demo mode, the badge is hidden and no synthetic metrics are shown.

| Feature / Tool | Default Provider (when `NEBIUS_API_KEY` is set) | Fallback Provider | Output Format |
| --- | --- | --- | --- |
| Our Story | Nebius (`zai-org/GLM-5.3-Flash`) | Gemini (`gemini-3.5-flash-lite`) | JSON `{ title, subtitle, sections: [{ heading, body, memoryIds }] }` |
| Memory Poster Title & Caption | Nebius (`zai-org/GLM-5.3-Flash`) | Gemini (`gemini-3.5-flash-lite`) | JSON `{ title, subtitle, caption, isCreativeSuggestion }` |
| Funny Awards | Nebius (`zai-org/GLM-5.3-Flash`) | Gemini (`gemini-3.5-flash-lite`) | JSON (kind, playful, non-insulting rules enforced) |
| Celebration Greetings | Nebius (`zai-org/GLM-5.3-Flash`) | Gemini (`gemini-3.5-flash-lite`) | JSON `{ headline, body, closingLine, isCreativeSuggestion }` |
| Our Yearbook | Nebius (`zai-org/GLM-5.3-Flash`) | Gemini (`gemini-3.5-flash-lite`) | Structured JSON across 7 yearbook pages |
| Memory Summary Generator | Nebius (`zai-org/GLM-5.3-Flash`) | Gemini (`gemini-3.5-flash-lite`) | JSON `{ headline, summary, highlights, themes }` |
| Activity Planning Assistant | Nebius / Gemini | Gemini (`gemini-3.5-flash-lite`) | JSON `{ name, description, category, itinerary, safetyTip }` |

### Environment Setup

```bash
NEBIUS_API_KEY=your_nebius_token_factory_key
NEBIUS_BASE_URL=https://api.tokenfactory.nebius.com/v1
NEBIUS_MODEL_ID=zai-org/GLM-5.3-Flash

# Optional fallback / secondary provider
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

### Demo Mode Transparency

If `GEMINI_API_KEY` (or `NEBIUS_API_KEY` when using Nebius) is missing or an upstream request fails, the app **never** pretends sample output came from a live AI model. Instead, it displays a clearly labeled **"Demo mode — sample output"** banner with configuration instructions, and generates structured drafts grounded only in the circle's submitted memories.

## 60–90 Second Demo Flow

1. Open **Home** and explore the seeded **College Memories** sample circle and sample creations.
2. Click **Create Your Circle** and create a circle with your nickname and cover photo.
3. Copy the `#/join/<circleId>/<token>` invite link (and optionally open it in another browser profile to join with a new nickname).
4. Add a memory with uploaded photos, a story, date, and optional voice note, and answer the Question of the day.
5. Open **AI Memory Studio**, generate **Our Story**, **Our Yearbook**, or a **Memory Poster**, edit text inline, download PNG/PDF, and **Share with circle**.
6. Browse **Explore Together** (Madurai, Chennai, Bengaluru) and try the **AI Activity Planning Assistant** or **Request to join** demo verification flow.
