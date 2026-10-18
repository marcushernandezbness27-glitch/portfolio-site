<!--
Site-level facts for the chat assistant's knowledge base (scripts/build-kb.mjs).
HARD RULE (same as content.ts): only facts that are true and already public on the site.
Each "## " section becomes one retrievable chunk. Rebuild with: npm run kb:build
-->

## Rates and pricing
Marcus doesn't publish rates. Each project is scoped after he understands what needs to be built, so the assistant can't quote a price. The best next step is to describe the project, and Marcus follows up by email.

## How to work with Marcus
Leave your name, email and a short description of what you need in this chat, and Marcus replies by email. His code and project write-ups are public on GitHub: https://github.com/marcushernandezbness27-glitch

## What this site is
marcushq.buzz is Marcus Hernandez's portfolio and a working demo in itself. The site instruments itself (server-side page views, consent mode v2, GTM and GA4 only after consent), syncs its Work list from GitHub repos tagged "portfolio", and publishes a case study for each build, including what didn't work. How it works is documented on the Colophon page: /colophon

## About this chat assistant
This assistant runs on Google Gemini (free tier), built by Marcus as a portfolio piece. It answers from this site's own content (case studies, project summaries, services and this FAQ) using retrieval: each question is matched against the site's content, and only the closest passages are given to the model. Because it's Gemini's free tier, Google may use chat messages to improve its products, so don't share sensitive information. Chats are stored for 30 days so Marcus can review answer quality, then deleted. If the assistant doesn't know something, it says so instead of guessing.
