# LexiVault PWA

Multilingual AI dictionary, phrase guide, translator, and spaced-repetition flashcard & quiz vault powered by Cloudflare Workers, Workers KV, and Gemini (`gemini-3.5-flash-lite`).

## Deploy to Cloudflare Workers

1. Install dependencies:
   ```bash
   npm install
   ```
2. Log in to Cloudflare:
   ```bash
   npx wrangler login
   ```
3. Set your Gemini API key secret (if not already set):
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```
4. Deploy:
   ```bash
   npm run deploy
   ```
