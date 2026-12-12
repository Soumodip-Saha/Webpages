# LexiVault PWA

A full-stack, offline-first AI dictionary, phrase guide, translator, and spaced-repetition vocabulary vault built with **Cloudflare Workers**, **Workers KV**, **IndexedDB**, and **Google Gemini (`gemini-3.5-flash-lite`)**.

Live App: [lexivault-pwa.soumodipsaha8e.workers.dev](https://www.google.com/search?q=https%3A%2F%2Flexivault-pwa.soumodipsaha8e.workers.dev)

## Architecture

```mermaid
flowchart LR
    PWA["PWA Frontend (public/index.html + IndexedDB + SW)"] -->|HTTPS /api/*| Worker["Cloudflare Worker (src/worker.js)"]
    Worker <-->|Read / Cache / Sync| KV["Cloudflare Workers KV (LEXIVAULT_KV)"]
    Worker -->|JSON Prompt on Cache Miss| Gemini["Google Gemini API (gemini-3.5-flash-lite)"]
    PWA <-->|Autocomplete| Wiki["Wiktionary OpenSearch & Datamuse"]
```

### Request & Data Flow
1. **Local-First Lookup:** The PWA checks **IndexedDB** (`LexiVaultDB`) first for instant offline access and preserves local data with automatic KV backfill if a remote profile is empty.
2. **Edge Caching in KV:** On a cache miss, the Cloudflare Worker checks **Workers KV** (`def:<word>`, `tr:<lang>:<text>`, `quiz:<mode>:<word>`, and `user:<username>`).
3. **AI Generation:** Uncached lookups, phrase explanations, translations, follow-up Q&As, and spaced-repetition quiz batches call **Gemini (`gemini-3.5-flash-lite`)** with structured JSON output and cache the result in KV.

## Features

- **Multilingual AI Dictionary:** Auto-detects or hints across 14 languages (`English`, `German`, `French`, `Spanish`, `Italian`, `Portuguese`, `Bengali`, `Hindi`, `Japanese`, `Korean`, `Arabic`, `Russian`, `Chinese`).
- **Elaborate Definitions:** 25–45 word primary definitions, up to 4 numbered senses with part-of-speech tags, **Usage & Nuance** notes, **Etymology & Origin**, customizable synonym/example counts (sliders + number inputs), IPA, and browser `speechSynthesis` pronunciation.
- **Smart Input & Guards:** Multilingual predictive autocomplete (Wiktionary OpenSearch + Datamuse + local cache), proper-noun/name recognition, and clickable single-word typo suggestions.
- **Phrase & Translate Modes:** Dedicated `/api/phrase` idiom/expression breakdown (including literal meaning) and `/api/translate` with pronunciation and usage notes.
- **Follow-Up Q&A:** Ask contextual follow-up questions (`/api/ask`) on any word or phrase card, saved per entry in IndexedDB.
- **Separate History & Bookmarks:** Independent lists with timestamps, **Quick Bookmarks** previews on the Search screen, batch checkboxes (`Select All`, `Delete`, `Share`), and **Export Selected** (`.txt` words-only or `.json` with full definitions).
- **Smart Spaced-Repetition Quiz Mode:** Dedicated **Flashcards** tab with three modes:
  - **Classic Cards:** SM-2 scheduling (`Again`, `Good`, `Easy`) with due counters.
  - **Fill-in-Blank Quiz:** Auto-generated cloze sentences from your KV bookmarks (`/api/quiz`) with multiple-choice or typed-answer mode.
  - **Context Quiz:** Auto-generated contextual scenario questions with explanations and automatic `/api/srs` interval updates.
- **Backups & Vault Security:** Optional SHA-256 4-digit PIN per username (`X-User-Pin` + `/api/pin`), full JSON backup, Anki CSV export, and deduplicated `.json` / `.txt` import.

## Setup & Deployment

### Prerequisites
- [Node.js](https://www.google.com/search?q=https%3A%2F%2Fnodejs.org%2F) (v18+)
- A [Cloudflare](https://www.google.com/search?q=https%3A%2F%2Fdash.cloudflare.com%2F) account
- A free [Google AI Studio](https://www.google.com/search?q=https%3A%2F%2Faistudio.google.com%2F) Gemini API key

### Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Authenticate Wrangler with Cloudflare:**
   ```bash
   npx wrangler login
   ```

3. **Create a Workers KV namespace:**
   ```bash
   npx wrangler kv namespace create LEXIVAULT_KV
   ```
   Copy the returned `id` into `wrangler.toml`:
   ```toml
   [[kv_namespaces]]
   binding = "LEXIVAULT_KV"
   id = "<YOUR_KV_NAMESPACE_ID>"
   ```

4. **Set your Gemini API key as a Worker secret:**
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

5. **Run locally or deploy live:**
   ```bash
   npm run dev     # Local development
   npm run deploy  # Deploy to Cloudflare Workers
   ```
