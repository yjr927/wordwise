# Wordwise

The site runs without a build step. Put the contents of this folder at the repository root. Open index.html for local practice. A static host can serve the local rule-based review, upload, and practice features.

## Optional server-side AI

The included api/coach.js is a Node function for a Vercel-style deployment. Use a private preview or configure access controls and rate limits before enabling paid requests. The demo endpoint has no built-in authentication. Do not commit keys or enter them in app.js. Configure AI_API_KEY, AI_CHAT_URL (complete HTTPS chat completions endpoint) and AI_MODEL on the server. The provider must accept a messages array with bearer authentication and return choices[0].message.content. Redeploy after configuration. Static GitHub Pages alone cannot run this function.

Local review parses plain text or the main DOCX body in memory. The optional Explain with AI button asks for confirmation before sending the displayed excerpt and selected verb. Use anonymized examples. No API key is included.

This public edition excludes research datasets and fitted model tables.
