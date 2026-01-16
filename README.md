# Orbital

A production-ready monorepo for launching tokens and managing Telegram bots on Solana, powered by AI.

## Features

- 🚀 **Token Launch**: Create and deploy SPL tokens on Solana
- 🤖 **Telegram Bots**: Multi-tenant bot engine with AI integration
- 🧠 **AI Integration**: HuggingFace-powered text/image generation and analysis
- 🔐 **Wallet Authentication**: Secure login via Solana wallet signatures
- 📱 **Modern UI**: Next.js frontend with Tailwind CSS and shadcn/ui
- ⚡ **Fast API**: Fastify backend with TypeScript and Zod validation

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, shadcn/ui, Solana Wallet Adapter
- **Backend**: Fastify, TypeScript, Prisma, PostgreSQL, JWT
- **Blockchain**: Solana Web3.js, SPL Token
- **AI**: HuggingFace Inference API
- **Bot Engine**: Telegraf (Telegram Bot API)
- **Monorepo**: pnpm workspaces, Turborepo
- **Deployment**: Railway (Docker)

## Project Structure

```
orbital/
├── apps/
│   ├── frontend/          # Next.js application
│   └── backend/           # Fastify API server
├── packages/
│   ├── db/               # Prisma database client
│   ├── solana/           # Solana utilities & token launch
│   ├── ai/               # HuggingFace client wrapper
│   └── telegram/         # Multi-tenant bot engine
├── package.json
├── turbo.json
├── tsconfig.json
└── README.md
```

## Prerequisites

- Node.js 18+
- pnpm
- PostgreSQL database
- Solana wallet (Phantom, Solflare, etc.)
- Telegram Bot Token (from @BotFather)
- HuggingFace API key

## Local Development

### 1. Clone and Install

```bash
git clone <repository-url>
cd orbital
pnpm install
```

### 2. Environment Setup

Copy environment files and configure:

```bash
# Frontend
cp apps/frontend/env.example apps/frontend/.env.local

# Backend
cp apps/backend/env.example apps/backend/.env.local
```

Configure the following environment variables:

#### Backend (.env.local)
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/orbital"

# JWT
JWT_SECRET=your-super-secret-jwt-key-here

# Solana
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_SECRET_KEY=your-solana-secret-key-here

# HuggingFace AI
HUGGINGFACE_API_KEY=your-huggingface-api-key-here

# Pinata IPFS
PINATA_JWT=your-pinata-jwt-here
PINATA_GATEWAY_BASE=https://gateway.pinata.cloud/ipfs
PINNED_MINT=your-pinned-token-mint-address
TREASURY_ADDRESS=your-treasury-solana-address
ENCRYPTION_KEY=your-32-character-encryption-key

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

#### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_SOLANA_NETWORK=devnet
```

### 3. Database Setup

```bash
# Generate Prisma client
pnpm db:generate

# Push database schema
pnpm db:push

# (Optional) Open Prisma Studio
pnpm db:studio
```

### 4. Start Development Servers

```bash
# Start all services
pnpm dev

# Or start individually:
pnpm dev --filter=@orbital/frontend  # Frontend on :3000
pnpm dev --filter=@orbital/backend   # Backend on :3001
```

Visit [http://localhost:3000](http://localhost:3000) to see the application. The app will automatically redirect to the landing page. Use the navigation to access:
- **Landing Page** (`/landing`) - Overview and features
- **Documentation** (`/docs`) - Complete user guide
- **Token Launch** (`/launch`) - Launch new tokens
- **Explorer** (`/explorer`) - Browse tokens
- **AI Personality** (`/personality`) - Build AI personalities
- **Bot Manager** (`/bots`) - Manage Telegram bots

## Railway Deployment

### Prerequisites

1. Create a Railway account at [railway.app](https://railway.app)
2. Install Railway CLI: `npm install -g @railway/cli`
3. Login: `railway login`

### Database Setup

1. Create a PostgreSQL database on Railway
2. Copy the `DATABASE_URL` from Railway dashboard

### Deploy Frontend

1. Navigate to frontend directory:
   ```bash
   cd apps/frontend
   ```

2. Create Railway project:
   ```bash
   railway init
   ```

3. Set environment variables in Railway dashboard:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend-url.railway.app
   NEXT_PUBLIC_SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
   NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
   ```

4. Deploy:
   ```bash
   railway deploy
   ```

### Deploy Backend

1. Navigate to backend directory:
   ```bash
   cd apps/backend
   ```

2. Create Railway project:
   ```bash
   railway init
   ```

3. Set environment variables in Railway dashboard:
   ```
   DATABASE_URL=your-railway-postgres-url
   JWT_SECRET=your-super-secret-jwt-key
   SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
   SOLANA_SECRET_KEY=your-solana-secret-key
   HUGGINGFACE_API_KEY=your-huggingface-api-key
   PINATA_JWT=your-pinata-jwt-here
   PINATA_GATEWAY_BASE=https://gateway.pinata.cloud/ipfs
   PINNED_MINT=your-pinned-token-mint-address
   TREASURY_ADDRESS=your-treasury-solana-address
   ENCRYPTION_KEY=your-32-character-encryption-key
   FRONTEND_URL=https://your-frontend-url.railway.app
   ```

4. Deploy:
   ```bash
   railway deploy
   ```

5. Run database migrations on Railway:
   ```bash
   railway run pnpm db:push
   ```

### Domain Configuration

1. In Railway dashboard, add custom domains for both services
2. Update CORS settings in backend environment variables
3. Update API URL in frontend environment variables

## API Documentation

### Authentication

All API endpoints (except `/health`) require JWT authentication via cookie.

#### Login with Wallet
```http
POST /api/auth/login
Content-Type: application/json

{
  "walletAddress": "your-solana-wallet-address",
  "signature": "base64-encoded-signature",
  "message": "Sign this message to authenticate",
  "timestamp": 1640995200000
}
```

### Token Management

#### Launch Token
```http
POST /api/tokens
Authorization: Bearer <jwt-token>

{
  "name": "My Token",
  "symbol": "MTK",
  "description": "My awesome token",
  "decimals": 9,
  "initialSupply": 1000000
}
```

#### Get User Tokens
```http
GET /api/tokens
Authorization: Bearer <jwt-token>
```

### Telegram Bots

#### Create Bot
```http
POST /api/telegram/bots
Authorization: Bearer <jwt-token>

{
  "botToken": "your-bot-token-from-botfather",
  "botUsername": "your_bot_username"
}
```

#### Send Message
```http
POST /api/telegram/bots/{botId}/send
Authorization: Bearer <jwt-token>

{
  "chatId": "123456789",
  "text": "Hello from Orbital!"
}
```

### AI Features

#### Generate Text
```http
POST /api/ai/generate-text
Authorization: Bearer <jwt-token>

{
  "prompt": "Write a creative story about",
  "maxLength": 100,
  "temperature": 0.7
}
```

#### Generate Image
```http
POST /api/ai/generate-image
Authorization: Bearer <jwt-token>

{
  "prompt": "A beautiful sunset over mountains",
  "width": 512,
  "height": 512
}
```

### File Uploads

#### Upload Token Assets
```http
POST /api/uploads/token-assets
Content-Type: multipart/form-data
Authorization: Bearer <jwt-token>

Form Data:
- logo: File (required) - PNG/JPG/WebP, max 10MB
- banner: File (optional) - PNG/JPG/WebP, max 10MB

Response:
{
  "logoIpfs": "Qm...",
  "logoGatewayUrl": "https://gateway.pinata.cloud/ipfs/Qm...",
  "bannerIpfs": "Qm...",        // optional
  "bannerGatewayUrl": "https://..." // optional
}
```

#### Create Token Metadata
```http
POST /api/uploads/token-metadata
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "name": "My Token",
  "symbol": "MTK",
  "description": "My awesome token description",
  "logoGatewayUrl": "https://gateway.pinata.cloud/ipfs/Qm...",
  "bannerGatewayUrl": "https://gateway.pinata.cloud/ipfs/Qm...", // optional
  "links": "[{\"label\": \"Website\", \"url\": \"https://example.com\"}]", // JSON string
  "attributes": "[{\"trait_type\": \"Rarity\", \"value\": \"Legendary\"}]" // JSON string
}

Response:
{
  "metadataUri": "ipfs://Qm...",
  "metadataGatewayUrl": "https://gateway.pinata.cloud/ipfs/Qm...",
  "ipfsHash": "Qm..."
}
```

### Token Launch

#### Prepare Token Launch
```http
POST /api/launch/prepare
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "name": "My Project",
  "description": "Project description",
  "links": [{"label": "Website", "url": "https://example.com"}],
  "tokenName": "My Token",
  "tokenSymbol": "MTK",
  "tokenDescription": "Token description",
  "decimals": 9,
  "initialSupply": 1000000,
  "logoIpfs": "Qm...",
  "logoGatewayUrl": "https://gateway.pinata.cloud/ipfs/Qm...",
  "bannerIpfs": "Qm...", // optional
  "bannerGatewayUrl": "https://gateway.pinata.cloud/ipfs/Qm...", // optional
  "walletAddress": "user-solana-address"
}

Response:
{
  "launchId": "token-id",
  "mintAddress": "derived-mint-address",
  "transactionsBase64": ["base64-tx1", "base64-tx2", "base64-tx3"]
}
```

#### Confirm Token Launch
```http
POST /api/launch/confirm
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "launchId": "token-id",
  "signatures": ["on-chain-tx-signature-1", "on-chain-tx-signature-2", "on-chain-tx-signature-3"]
}

Response:
{
  "success": true,
  "tokenId": "token-id",
  "projectId": "project-id"
}
```

#### Get Launch Status
```http
GET /api/launch/{launchId}/status
Authorization: Bearer <jwt-token>

Response:
{
  "launchId": "token-id",
  "status": "PENDING|LIVE|FAILED",
  "projectId": "project-id",
  "tokenId": "token-id",
  "mintAddress": "mint-address",
  "symbol": "MTK",
  "name": "My Token",
  "createdAt": "2024-01-01T00:00:00.000Z"

}
```

## Background Services

### Analytics Indexer

The application includes a background indexer that automatically runs every 60 seconds to:

- **Fetch Pool Data**: Query AMM pools for each launched token
- **Calculate Metrics**: Derive price, liquidity, market cap from pool state
- **Store Snapshots**: Save `PriceSnapshot` records to database
- **Track Trades**: Index recent trade history (placeholder implementation)

The indexer uses simulated data for demonstration. In production, integrate with:
- Raydium AMM
- Orca Whirlpools
- Jupiter Aggregator
- Pump.fun pools

### Ranking Algorithm

Token ranking follows this priority:
1. **Pinned Token**: `PINNED_MINT` environment variable (always #1 if exists)
2. **Boosted Tokens**: Active boosts ordered by expiration date
3. **Sorted by Criteria**: Market cap, volume, new launches, etc.

### Explorer Analytics

#### Get Token List
```http
GET /api/explorer/tokens?sort=volume24h|new|boosted|mcap&search=term&page=1&limit=20

Response:
{
  "tokens": [
    {
      "id": "token-id",
      "mintAddress": "mint-address",
      "symbol": "MTK",
      "name": "My Token",
      "price": "0.001234",
      "volume24h": "1234.56",
      "liquidity": "5678.90",
      "marketCap": "123456.78",
      "isBoosted": true,
      "boostEndsAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "pages": 5
  }
}
```

#### Get Token Details
```http
GET /api/explorer/token/{mintAddress}

Response:
{
  "id": "token-id",
  "mintAddress": "mint-address",
  "symbol": "MTK",
  "name": "My Token",
  "description": "Token description",
  "price": "0.001234",
  "volume24h": "1234.56",
  "liquidity": "5678.90",
  "marketCap": "123456.78",
  "priceChange24h": "5.67",
  "recentTrades": [...],
  "isBoosted": true,
  "activeBoosts": [...]
}
```

#### Get Token Chart
```http
GET /api/explorer/token/{mintAddress}/chart?interval=1m|5m|1h

Response:
{
  "interval": "5m",
  "data": [
    {
      "timestamp": "2024-01-01T00:00:00.000Z",
      "price": 0.001234,
      "volume": 1234.56
    }
  ]
}
```

## Boost System

### Create Token Boost
```http
POST /api/boosts/create
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "mintAddress": "token-mint-address",
  "durationHours": 24
}

Response:
{
  "boostId": "boost_1234567890_abc123",
  "exactAmountSol": 0.241,
  "treasuryAddress": "treasury-solana-address",
  "reference": "boost_1234567890_abc123"
}
```

### Confirm Token Boost
```http
POST /api/boosts/confirm
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "boostId": "boost_1234567890_abc123",
  "signature": "transaction-signature"
}

Response:
{
  "success": true,
  "boostId": "boost_1234567890_abc123",
  "startsAt": "2024-01-01T00:00:00.000Z",
  "endsAt": "2024-01-02T00:00:00.000Z"
}
```

### Get Boost Pricing
```http
GET /api/boosts/pricing

Response:
{
  "basePricePerHour": 0.01,
  "fee": 0.001,
  "maxDurationHours": 168,
  "minDurationHours": 1
}
```

### Get Active Boosts
```http
GET /api/boosts/active

Response:
{
  "boosts": [
    {
      "id": "boost-id",
      "token": {
        "id": "token-id",
        "mintAddress": "mint-address",
        "symbol": "MTK",
        "name": "My Token"
      },
      "amountSol": "0.241",
      "startsAt": "2024-01-01T00:00:00.000Z",
      "endsAt": "2024-01-02T00:00:00.000Z",
      "timeRemaining": 3600000
    }
  ]
}
```

## Background Services

### Boost Verifier
Automatically scans treasury wallet transactions every 30 seconds to:
- Find unmatched boost payments
- Auto-confirm pending boosts
- Activate token promotions

**Pricing**: 0.01 SOL/hour + 0.001 SOL fee
**Duration**: 1-168 hours (1 week max)
**Verification**: Amount, recipient, and reference/memo matching

## Trading System

### Get Trade Quote
```http
GET /api/trade/quote?mint={mintAddress}&side=buy|sell&amount={amount}

Response:
{
  "inputAmount": 0.1,
  "outputAmount": 1000.5,
  "price": 0.00010005,
  "fee": 0.0001,
  "slippage": 0.0005,
  "minimumReceived": 995.25
}
```

### Build Trade Transaction
```http
POST /api/trade/build
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "mint": "token-mint-address",
  "side": "buy",
  "amount": 0.1,
  "wallet": "user-wallet-address"
}

Response:
{
  "transactionBase64": "base64-encoded-transaction",
  "quote": {
    "inputAmount": 0.1,
    "outputAmount": 1000.5,
    "price": 0.00010005,
    "fee": 0.0001,
    "slippage": 0.0005,
    "minimumReceived": 995.25
  }
}
```

### Confirm Trade
```http
POST /api/trade/confirm
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "mint": "token-mint-address",
  "signature": "transaction-signature",
  "side": "buy",
  "amountIn": 0.1,
  "amountOut": 1000.5,
  "price": 0.00010005
}

Response:
{
  "success": true
}
```

## AI Personality System

### Get Personality Presets
```http
GET /api/personality/presets

Response:
{
  "presets": [
    {
      "id": "helpful_assistant",
      "name": "Helpful Assistant",
      "description": "A friendly and knowledgeable AI assistant",
      "systemPrompt": "...",
      "rulesJson": {...},
      "exampleInputs": [...]
    }
  ]
}
```

### Create Personality
```http
POST /api/personality/create
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "projectId": "project-id",
  "preset": "helpful_assistant",
  "customPrompt": "Custom system prompt (optional)",
  "customRules": {...},
  "temperature": 0.7,
  "maxTokens": 500
}

Response:
{
  "id": "personality-id",
  "projectId": "project-id",
  "preset": "helpful_assistant",
  "systemPrompt": "...",
  "rulesJson": {...},
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Test Personality
```http
POST /api/personality/{id}/test
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "input": "Hello, how are you?"
}

Response:
{
  "response": "I'm doing well, thank you for asking! How can I help you today?"
}
```

### Generate AI Response
```http
POST /api/personality/{id}/generate
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "input": "What's the weather like?",
  "conversationHistory": [
    {"role": "user", "content": "Hi"},
    {"role": "assistant", "content": "Hello! How can I help?"}
  ]
}

Response:
{
  "response": "I'd be happy to help with weather information..."
}
```

## Telegram Bot System

### Create Bot
```http
POST /api/telegram/bots/create
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "projectId": "project-id",
  "botToken": "telegram-bot-token",
  "personalityId": "personality-id (optional)"
}

Response:
{
  "success": true,
  "bot": {
    "id": "bot-id",
    "botUsername": "mybot",
    "status": "active",
    "personalityId": "personality-id"
  }
}
```

### Get Project Bots
```http
GET /api/telegram/bots/project/{projectId}
Authorization: Bearer <jwt-token>

Response:
{
  "bots": [
    {
      "id": "bot-id",
      "botUsername": "mybot",
      "status": "active",
      "personality": {
        "id": "personality-id",
        "preset": "helpful_assistant"
      }
    }
  ]
}
```

### Update Bot Configuration
```http
PUT /api/telegram/bots/{botId}
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "personalityId": "new-personality-id",
  "status": "active",
  "rateLimitPerMinute": 15
}

Response:
{
  "success": true
}
```

### Send Message via Bot
```http
POST /api/telegram/bots/{botId}/send
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "chatId": "123456789",
  "text": "Hello from API!"
}

Response:
{
  "success": true
}
```

## Development Commands

```bash
# Install dependencies
pnpm install

# Start development servers
pnpm dev

# Build all packages
pnpm build

# Run linting
pnpm lint

# Format code
pnpm format

# Run tests
pnpm test

# Database commands
pnpm db:generate    # Generate Prisma client
pnpm db:push        # Push schema to database
pnpm db:migrate     # Run migrations
pnpm db:studio      # Open Prisma Studio
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For support, please open an issue on GitHub or contact the maintainers.