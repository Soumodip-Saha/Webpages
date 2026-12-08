# LexiVault PWA (Cloudflare Worker + KV)

AI-powered vocabulary & dictionary PWA with automatic language detection, structured Gemini definitions, separate **History** and **Bookmarks** lists, IndexedDB local caching, and username-based Cloudflare KV sync.

## Deploy in 4 Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create a Cloudflare KV namespace:**
   ```bash
   npx wrangler kv namespace create LEXIVAULT_KV
   ```
   Copy the returned `id` into `wrangler.toml` (`id = "..."`).

3. **Set your Gemini API key as a Worker secret:**
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

4. **Deploy:**
   ```bash
   npm run deploy
   ```

Once deployed, open the `*.workers.dev` URL on your phone and tap **Add to Home Screen** to install it as a PWA. The frontend automatically talks to `/api/*` on the same Worker origin.
