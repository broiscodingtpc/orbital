'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, TrendingUp, Zap, Clock, DollarSign } from 'lucide-react'

interface Token {
  id: string
  mintAddress: string
  symbol: string
  name: string
  description?: string
  logoUrl?: string
  price: string
  volume24h: string
  liquidity: string
  marketCap: string
  isBoosted: boolean
  boostEndsAt?: string
  createdAt: string
}

interface TokenListResponse {
  tokens: Token[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

type SortOption = 'volume24h' | 'new' | 'boosted' | 'mcap'

export default function ExplorerPage() {
  const [tokens, setTokens] = useState<Token[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortOption>('mcap')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState<TokenListResponse['pagination'] | null>(null)

  useEffect(() => {
    fetchTokens()
  }, [search, sort, page])

  const fetchTokens = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        sort,
        page: page.toString(),
        limit: '20',
      })
      if (search) params.set('search', search)

      const response = await fetch(`/api/explorer/tokens?${params}`)
      const data: TokenListResponse = await response.json()
      setTokens(data.tokens)
      setPagination(data.pagination)
    } catch (error) {
      console.error('Failed to fetch tokens:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatNumber = (num: string) => {
    const parsed = parseFloat(num)
    if (parsed >= 1e9) return `$${(parsed / 1e9).toFixed(2)}B`
    if (parsed >= 1e6) return `$${(parsed / 1e6).toFixed(2)}M`
    if (parsed >= 1e3) return `$${(parsed / 1e3).toFixed(2)}K`
    return `$${parsed.toFixed(4)}`
  }

  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            🧭 Token Explorer
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Discover and analyze launched tokens
          </p>
        </div>

        {/* Filters */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search tokens by name, symbol, or address..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={sort} onValueChange={(value) => setSort(value as SortOption)}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mcap">Market Cap</SelectItem>
                  <SelectItem value="volume24h">24h Volume</SelectItem>
                  <SelectItem value="new">Recently Launched</SelectItem>
                  <SelectItem value="boosted">Boosted</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Token Grid */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
              {tokens.map((token) => (
                <Card key={token.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        {token.logoUrl ? (
                          <img
                            src={token.logoUrl}
                            alt={token.symbol}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <span className="text-sm font-semibold">{token.symbol.slice(0, 2)}</span>
                          </div>
                        )}
                        <div>
                          <CardTitle className="text-lg">{token.name}</CardTitle>
                          <CardDescription>{token.symbol}</CardDescription>
                        </div>
                      </div>
                      {token.isBoosted && (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <Zap className="w-3 h-3" />
                          Boosted
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-300">Price</span>
                        <span className="font-semibold">{formatNumber(token.price)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-300">Market Cap</span>
                        <span>{formatNumber(token.marketCap)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-300">24h Volume</span>
                        <span>{formatNumber(token.volume24h)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-300">Liquidity</span>
                        <span>{formatNumber(token.liquidity)}</span>
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t">
                      <Link href={`/explorer/token/${token.mintAddress}`}>
                        <Button variant="outline" className="w-full">
                          View Details
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="flex justify-center gap-2">
                <Button
                  variant="outline"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                <span className="flex items-center px-4">
                  Page {page} of {pagination.pages}
                </span>
                <Button
                  variant="outline"
                  disabled={page === pagination.pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            )}

            {/* Empty State */}
            {tokens.length === 0 && !loading && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Search className="w-12 h-12 mx-auto" />
                </div>
                <h3 className="text-lg font-semibold text-gray-600 dark:text-gray-300 mb-2">
                  No tokens found
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  Try adjusting your search or filters
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}