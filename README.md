# Pragmatic Study Agent

A calm, adaptive AI study supervisor for Singapore students (JC / Poly / Uni) — built with Next.js, Claude API, PostgreSQL, and (Phase 3) blockchain session verification on Base.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 14 (App Router) + Tailwind CSS + Framer Motion |
| AI | Claude API (`claude-sonnet-4-6`) — streamed responses |
| Database | PostgreSQL via Prisma ORM |
| Blockchain (Phase 3) | Solidity on Base L2 + Ethers.js |

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment
```bash
cp .env.example .env.local
# Fill in ANTHROPIC_API_KEY and DATABASE_URL
```

### 3. Set up PostgreSQL
Make sure PostgreSQL is running, then:
```bash
npm run db:push        # Push schema to DB
npm run db:generate    # Generate Prisma client
```

### 4. Run dev server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be routed to onboarding on first visit.

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts          # Streaming Claude chat endpoint
│   │   ├── onboard/route.ts       # Create new user from onboarding
│   │   ├── session/log/route.ts   # Log completed study session + update streak
│   │   └── user/route.ts          # Fetch user profile + stats
│   ├── onboarding/page.tsx        # First-time setup wizard
│   ├── page.tsx                   # Main app (chat)
│   ├── globals.css                # Design tokens + animations
│   └── layout.tsx                 # Root layout
├── components/
│   ├── ChatInterface.tsx          # Main chat UI with streaming
│   ├── Sidebar.tsx                # Streak, stats, recent sessions
│   ├── SessionTracker.tsx         # Active session timer + end modal
│   └── OnboardingFlow.tsx         # Multi-step onboarding wizard
├── lib/
│   ├── anthropic.ts               # Claude SDK client
│   ├── db.ts                      # Prisma singleton
│   └── system-prompt.ts           # Dynamic system prompt builder
└── types/
    └── index.ts                   # Shared TypeScript types
prisma/
└── schema.prisma                  # DB schema (User, StudySession, QuizResult, Message)
```

---

## Phase Roadmap

### ✅ Phase 1 — Core App (this scaffold)
- [x] Claude API streaming chat
- [x] 5-step onboarding flow
- [x] Dynamic system prompt with user context
- [x] PostgreSQL session logging
- [x] Streak tracking + progressive overload logic
- [x] Sidebar with live stats
- [x] Active session timer with end-session modal

### Phase 2 — RAG Pipeline
- [ ] File upload endpoint (PDF/DOCX/PPTX)
- [ ] Pinecone vector store integration
- [ ] Chunk + embed uploaded notes
- [ ] Claude retrieves relevant chunks when generating tasks
- [ ] Quiz questions grounded in actual uploaded content

### Phase 3 — Blockchain
- [ ] Deploy `StudyLog.sol` to Base testnet
- [ ] RainbowKit wallet connection
- [ ] `logSession()` on-chain after each session
- [ ] ERC-1155 streak milestone badges (7, 30, 100 days)
- [ ] Verifiable study credential export

---

## Key Design Decisions

**Why Base L2?**
Low gas fees (~$0.001/tx), fast finality, EVM-compatible, and well-supported by Coinbase tools. Perfect for high-frequency micro-transactions like study session logging.

**Why off-chain for most data?**
Full session logs, chat history, and quiz results are too large and too frequent for on-chain storage. Only the session hash + timestamp goes on-chain — enough to prove "this student studied at this time for this duration" without burning gas on every message.

**Why progressive overload?**
The system mirrors how physical training works: consistent, gradual increases based on actual performance, not arbitrary targets. The baseline auto-adjusts after every session.

---

## Environment Variables

| Key | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `DATABASE_URL` | PostgreSQL connection string |
| `PINECONE_API_KEY` | Pinecone API key for Phase 2 retrieval |
| `PINECONE_INDEX_NAME` | Name of a 1024-dimension Pinecone index |
| `NEXT_PUBLIC_WALLET_CONNECT_ID` | (Phase 3) WalletConnect project ID |
| `SMART_CONTRACT_ADDRESS` | (Phase 3) Deployed StudyLog contract |
| `ALCHEMY_RPC_URL` | (Phase 3) Base RPC endpoint |
