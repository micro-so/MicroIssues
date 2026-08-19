# MicroIssues

An issue tracker UI backed by [Micro](https://micro.so) tasks. Inspired by Linear.

List and board views, keyboard shortcuts, and live updates. There is no extra database — every issue is a Micro task, read and written through [Micro Blocks](https://micro.so/developers).

**Status:** demo. Usable locally, not a hosted product.

## Quick start

```bash
git clone https://github.com/micro-so/MicroIssues.git
cd MicroIssues
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Required | What it is |
| --- | --- | --- |
| `MICRO_API_KEY` | yes | API key from [micro.so](https://micro.so) |
| `MICRO_TEAM_ID` | yes | Workspace / team id |
| `MICRO_BASE_URL` | no | Defaults to `https://developers.micro.so` |

Then:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Local only

The Next.js `/api` routes proxy your Micro API key. Do not deploy this to the public internet without adding auth. `.env.local` is gitignored — never commit it.

## Stack

Next.js (App Router) · React · Tailwind · [`@micro-so/sdk`](https://github.com/micro-so/micro-sdk-ts)

## License

MIT
