# Wordwise

This public demo offers curated exercises and rule-based review. It includes no corpus model. Static hosting supports personal OpenRouter authorization via PKCE. Connect before loading a draft. Refreshing clears the in-memory key. Disconnecting clears local access but does not revoke the key at OpenRouter.

Check with AI sends up to 4,000 characters to OpenRouter and a model provider after confirmation. Use anonymized text. Free models can have queues and rate limits.

For a private Vercel-style deployment configure OPENROUTER_API_KEY in the server environment. Never commit it. Enable deployment protection and rate limiting before using a shared key. GitHub Pages cannot run this server function.
