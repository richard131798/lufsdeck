# LUFSDeck

Measure Integrated LUFS, True Peak dBTP, and Dynamic Range 100% locally in your browser. Verify Spotify, YouTube, Apple Podcasts & EBU R128 loudness and export normalized WAV.

**Live Web App:** [https://lufsdeck.com/](https://lufsdeck.com/)

## Key Highlights
- **Free & Browser-First**: Runs directly in the browser with zero signup required.
- **Fast Edge Delivery**: Built with Astro static generation and Cloudflare Workers.
- **Read-Only MCP Server**: Exposes a public Streamable HTTP Model Context Protocol endpoint at `https://lufsdeck.com/mcp` (server card: `https://lufsdeck.com/mcp/server-card`).
- **Multilingual Coverage**: Includes localized routes (`/ja/`, `/de/`).

## Local Development
```bash
npm install
npm run dev
npm run build
```

## Configuration
Copy `wrangler.toml` / `wrangler.jsonc` placeholders (`YOUR_CLOUDFLARE_ACCOUNT_ID`, `YOUR_D1_DATABASE_ID`) to your own Cloudflare account before deploying.

---
Website: https://lufsdeck.com/
