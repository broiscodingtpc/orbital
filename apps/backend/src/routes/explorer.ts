/**
 * Explorer Routes for Public Token Analytics
 *
 * Public endpoints for token discovery and analytics:
 * - GET /explorer/tokens (paginated list with sorting/search)
 * - GET /explorer/token/:mint (detailed token info)
 * - GET /explorer/token/:mint/chart (price chart data)
 *
 * Ranking: Pinned mint → boosted tokens → sorted by criteria
 */

import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { prisma } from '@orbital/db'
import { handleError } from '../utils/errors'

// Validation schemas
const TokenListQuerySchema = z.object({
  sort: z.enum(['volume24h', 'new', 'boosted', 'mcap']).default('mcap'),
  search: z.string().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
})

const ChartQuerySchema = z.object({
  interval: z.enum(['1m', '5m', '1h']).default('5m'),
})

type SortOption = 'volume24h' | 'new' | 'boosted' | 'mcap'

export const explorerRoutes: FastifyPluginAsync = async (fastify) => {
  const PINNED_MINT = process.env.PINNED_MINT

  // GET /explorer/tokens
  fastify.get('/tokens', {
    schema: {
      querystring: TokenListQuerySchema
    }
  }, async (request, reply) => {
    try {
      const { sort, search, page, limit } = request.query as z.infer<typeof TokenListQuerySchema>
      const offset = (page - 1) * limit

      // Build where clause
      const where: any = {
        status: 'LIVE',
      }

      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { symbol: { contains: search, mode: 'insensitive' } },
          { mintAddress: { contains: search } },
        ]
      }

      // Get total count for pagination
      const total = await prisma.token.count({ where })

      // Get tokens with latest price data
      const tokens = await prisma.token.findMany({
        where,
        include: {
          project: {
            select: {
              name: true,
              owner: {
                select: {
                  walletAddress: true,
                },
              },
            },
          },
          priceSnapshots: {
            orderBy: { timestamp: 'desc' },
            take: 1,
            select: {
              price: true,
              volume: true,
              liquidity: true,
              marketCap: true,
              timestamp: true,
            },
          },
          boosts: {
            where: {
              status: 'active',
              endsAt: { gt: new Date() },
            },
            select: {
              id: true,
              endsAt: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      })

      // Apply ranking logic
      const rankedTokens = applyRanking(tokens, sort, PINNED_MINT)

      // Format response
      const formattedTokens = rankedTokens.map(token => ({
        id: token.id,
        mintAddress: token.mintAddress,
        symbol: token.symbol,
        name: token.name,
        description: token.description,
        logoUrl: token.logoUrl,
        bannerUrl: token.bannerUrl,
        decimals: token.decimals,
        supply: token.supply,
        status: token.status,
        createdAt: token.createdAt,
        project: token.project,
        price: token.priceSnapshots[0]?.price || '0',
        volume24h: token.priceSnapshots[0]?.volume || '0',
        liquidity: token.priceSnapshots[0]?.liquidity || '0',
        marketCap: token.priceSnapshots[0]?.marketCap || '0',
        lastUpdated: token.priceSnapshots[0]?.timestamp,
        isBoosted: token.boosts.length > 0,
        boostEndsAt: token.boosts[0]?.endsAt,
      }))

      return {
        tokens: formattedTokens,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // GET /explorer/token/:mint
  fastify.get('/token/:mint', async (request, reply) => {
    try {
      const { mint } = request.params as { mint: string }

      const token = await prisma.token.findUnique({
        where: { mintAddress: mint },
        include: {
          project: {
            include: {
              owner: {
                select: {
                  walletAddress: true,
                },
              },
            },
          },
          priceSnapshots: {
            orderBy: { timestamp: 'desc' },
            take: 1,
          },
          trades: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
          boosts: {
            where: {
              status: 'active',
              endsAt: { gt: new Date() },
            },
            orderBy: { createdAt: 'desc' },
          },
          pools: true,
        },
      })

      if (!token) {
        return reply.code(404).send({ error: 'Token not found' })
      }

      // Get 24h price change
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
      const yesterdayPrice = await prisma.priceSnapshot.findFirst({
        where: {
          tokenId: token.id,
          timestamp: { lte: yesterday },
        },
        orderBy: { timestamp: 'desc' },
      })

      const currentPrice = token.priceSnapshots[0]?.price || '0'
      const previousPrice = yesterdayPrice?.price || currentPrice
      const priceChange24h = ((parseFloat(currentPrice) - parseFloat(previousPrice)) / parseFloat(previousPrice)) * 100

      return {
        id: token.id,
        mintAddress: token.mintAddress,
        symbol: token.symbol,
        name: token.name,
        description: token.description,
        logoUrl: token.logoUrl,
        bannerUrl: token.bannerUrl,
        decimals: token.decimals,
        supply: token.supply,
        status: token.status,
        createdAt: token.createdAt,
        project: token.project,
        pools: token.pools,
        price: currentPrice,
        volume24h: token.priceSnapshots[0]?.volume || '0',
        liquidity: token.priceSnapshots[0]?.liquidity || '0',
        marketCap: token.priceSnapshots[0]?.marketCap || '0',
        priceChange24h: priceChange24h.toFixed(2),
        lastUpdated: token.priceSnapshots[0]?.timestamp,
        recentTrades: token.trades.map(trade => ({
          id: trade.id,
          signature: trade.signature,
          side: trade.side,
          amountIn: trade.amountIn,
          amountOut: trade.amountOut,
          price: trade.price,
          buyerWallet: trade.buyerWallet,
          createdAt: trade.createdAt,
        })),
        isBoosted: token.boosts.length > 0,
        activeBoosts: token.boosts,
      }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })

  // GET /explorer/token/:mint/chart
  fastify.get('/token/:mint/chart', {
    schema: {
      querystring: ChartQuerySchema
    }
  }, async (request, reply) => {
    try {
      const { mint } = request.params as { mint: string }
      const { interval } = request.query as z.infer<typeof ChartQuerySchema>

      // Find token
      const token = await prisma.token.findUnique({
        where: { mintAddress: mint },
        select: { id: true },
      })

      if (!token) {
        return reply.code(404).send({ error: 'Token not found' })
      }

      // Calculate time range based on interval
      const now = new Date()
      let startTime: Date
      let groupByMinutes: number

      switch (interval) {
        case '1m':
          startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000) // 24 hours
          groupByMinutes = 1
          break
        case '5m':
          startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) // 7 days
          groupByMinutes = 5
          break
        case '1h':
          startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) // 30 days
          groupByMinutes = 60
          break
      }

      // Get price snapshots
      const snapshots = await prisma.priceSnapshot.findMany({
        where: {
          tokenId: token.id,
          timestamp: { gte: startTime },
        },
        orderBy: { timestamp: 'asc' },
        select: {
          timestamp: true,
          price: true,
          volume: true,
        },
      })

      // Group by interval for cleaner charts
      const groupedData = groupSnapshotsByInterval(snapshots, groupByMinutes)

      return {
        interval,
        data: groupedData.map(item => ({
          timestamp: item.timestamp,
          price: parseFloat(item.price),
          volume: parseFloat(item.volume),
        })),
      }
    } catch (error: any) {
      return handleError(error, reply)
    }
  })
}

// Helper functions
function applyRanking(tokens: any[], sort: SortOption, pinnedMint?: string) {
  // Separate pinned token
  let pinnedToken = null
  let otherTokens = tokens

  if (pinnedMint) {
    const pinnedIndex = tokens.findIndex(t => t.mintAddress === pinnedMint)
    if (pinnedIndex !== -1) {
      pinnedToken = tokens[pinnedIndex]
      otherTokens = tokens.filter(t => t.mintAddress !== pinnedMint)
    }
  }

  // Separate boosted tokens (active boosts only)
  const boostedTokens = otherTokens.filter(t =>
    t.boosts.some((boost: any) =>
      boost.status === 'active' && new Date(boost.endsAt) > new Date()
    )
  )
  const regularTokens = otherTokens.filter(t =>
    !t.boosts.some((boost: any) =>
      boost.status === 'active' && new Date(boost.endsAt) > new Date()
    )
  )

  // Sort boosted tokens by boost end date (soonest first), then by sort criteria
  const sortedBoosted = boostedTokens.sort((a, b) => {
    // First sort by boost end date (ascending - soonest expiring first)
    const aBoost = a.boosts.find((boost: any) =>
      boost.status === 'active' && new Date(boost.endsAt) > new Date()
    )
    const bBoost = b.boosts.find((boost: any) =>
      boost.status === 'active' && new Date(boost.endsAt) > new Date()
    )

    if (aBoost && bBoost) {
      const aEndTime = new Date(aBoost.endsAt).getTime()
      const bEndTime = new Date(bBoost.endsAt).getTime()
      if (aEndTime !== bEndTime) {
        return aEndTime - bEndTime
      }
    }

    // Then sort by the selected criteria
    return sortTokens([a, b], sort)[0] === a ? -1 : 1
  })

  // Sort regular tokens by sort criteria
  const sortedRegular = sortTokens(regularTokens, sort)

  // Combine: pinned → boosted → regular
  return [
    ...(pinnedToken ? [pinnedToken] : []),
    ...sortedBoosted,
    ...sortedRegular,
  ]
}

function sortTokens(tokens: any[], sort: SortOption) {
  return tokens.sort((a, b) => {
    const aData = a.priceSnapshots[0] || {}
    const bData = b.priceSnapshots[0] || {}

    switch (sort) {
      case 'volume24h':
        return parseFloat(bData.volume || '0') - parseFloat(aData.volume || '0')
      case 'mcap':
        return parseFloat(bData.marketCap || '0') - parseFloat(aData.marketCap || '0')
      case 'new':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      case 'boosted':
        // Boosted tokens are already separated, sort by end date
        const aBoost = a.boosts[0]
        const bBoost = b.boosts[0]
        if (aBoost && bBoost) {
          return new Date(bBoost.endsAt).getTime() - new Date(aBoost.endsAt).getTime()
        }
        return 0
      default:
        return 0
    }
  })
}

function groupSnapshotsByInterval(snapshots: any[], minutes: number) {
  if (snapshots.length === 0) return []

  const grouped: { [key: string]: any } = {}

  snapshots.forEach(snapshot => {
    const timestamp = new Date(snapshot.timestamp)
    const roundedMinutes = Math.floor(timestamp.getMinutes() / minutes) * minutes
    const roundedTime = new Date(timestamp)
    roundedTime.setMinutes(roundedMinutes, 0, 0)

    const key = roundedTime.getTime().toString()

    if (!grouped[key]) {
      grouped[key] = {
        timestamp: roundedTime,
        price: snapshot.price,
        volume: snapshot.volume,
        count: 1,
      }
    } else {
      // Average price, sum volume
      const existing = grouped[key]
      existing.price = ((parseFloat(existing.price) * existing.count) + parseFloat(snapshot.price)) / (existing.count + 1)
      existing.volume = (parseFloat(existing.volume) + parseFloat(snapshot.volume)).toString()
      existing.count++
    }
  })

  return Object.values(grouped).sort((a: any, b: any) => a.timestamp - b.timestamp)
}