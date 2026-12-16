# Tokenwise

A free web app that shows engineers and founders how much they could save on LLM API bills. Describe your workload, and get a cost breakdown with cheaper model options, caching, batch and routing savings, and a shareable report.

Live demo: https://tokenwise-rho.vercel.app

> Work in progress. Screenshots and the demo video will be added here.

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in your own keys
npm run dev                  # http://localhost:3000
```

Checks:

```bash
npm run lint
npm run typecheck
npm test
```

## Environment variables

See `.env.example`. Secrets stay on the server and are never committed.

## Decisions

(Five trade-offs and why. Fill in as you build.)
