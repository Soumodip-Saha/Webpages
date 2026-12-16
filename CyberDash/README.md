# CyberDash — Cloudflare Wrangler Deployment

This project is pre-configured for **Cloudflare Workers + Durable Objects + Static Assets** (`wrangler.toml`), using **Wrangler v4** (`^4.173.1`) with zero runtime npm dependencies.

## Safe Local Setup (Windows / macOS / Linux)

1. **Install Wrangler**:
   ```bash
   npm install
   ```
   > **Note on `npm warn install-scripts`:** If your npm security policy (`allowScripts`) blocks postinstall scripts, `esbuild` and `workerd` (the official Cloudflare Workers local runtime) need their binary install scripts approved to run locally:
   > ```bash
   > npm install-scripts approve esbuild workerd
   > npm install
   > ```
   > If you prefer not to run any local install scripts at all, push this folder to a GitHub/GitLab repo and connect it in the **Cloudflare Dashboard → Workers & Pages → Create** so Cloudflare builds and deploys it in the cloud.

2. **Run locally**:
   ```bash
   npx wrangler dev
   ```

3. **Deploy to Cloudflare**:
   ```bash
   npx wrangler login
   npx wrangler deploy
   ```
