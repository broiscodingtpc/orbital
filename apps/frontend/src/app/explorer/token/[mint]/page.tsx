'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useWallet } from '@solana/wallet-adapter-react'
import { VersionedTransaction } from '@solana/web3.js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeft, ExternalLink, TrendingUp, TrendingDown, Zap, Coins, RefreshCw, ArrowUpDown } from 'lucide-react'

interface TokenDetail {
  id: string
  mintAddress: string
  symbol: string
  name: string
  description?: string
  logoUrl?: string
  bannerUrl?: string
  decimals: number
  supply: string
  status: string
  price: string
  volume24h: string
  liquidity: string
  marketCap: string
  priceChange24h: string
  lastUpdated?: string
  recentTrades: Array<{
    id: string
    signature: string
    side: string
    amountIn: string
    amountOut: string
    price: string
    buyerWallet: string
    createdAt: string
  }>
  isBoosted: boolean
  activeBoosts: Array<{
    id: string
    endsAt: string
  }>
}

interface ChartData {
  interval: string
  data: Array<{
    timestamp: string
    price: number
    volume: number
  }>
}

export default function TokenDetailPage() {
  const params = useParams()
  const mintAddress = params.mint as string

  const [token, setToken] = useState<TokenDetail | null>(null)
  const [chartData, setChartData] = useState<ChartData | null>(null)
  const [loading, setLoading] = useState(true)
  const [chartInterval, setChartInterval] = useState<'1m' | '5m' | '1h'>('5m')

  useEffect(() => {
    fetchTokenDetail()
  }, [mintAddress])

  useEffect(() => {
    if (token) {
      fetchChartData()

      // Set up auto-refresh for chart every 2 seconds
      const interval = setInterval(() => {
        fetchChartData()
      }, 2000)

      return () => clearInterval(interval)
    }
  }, [token, chartInterval])

  const fetchTokenDetail = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/explorer/token/${mintAddress}`)
      const data = await response.json()
      setToken(data)
    } catch (error) {
      console.error('Failed to fetch token detail:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchChartData = async () => {
    try {
      const response = await fetch(`/api/explorer/token/${mintAddress}/chart?interval=${chartInterval}`)
      const data = await response.json()
      setChartData(data)
    } catch (error) {
      console.error('Failed to fetch chart data:', error)
    }
  }

  const formatNumber = (num: string) => {
    const parsed = parseFloat(num)
    if (parsed >= 1e9) return `$${(parsed / 1e9).toFixed(2)}B`
    if (parsed >= 1e6) return `$${(parsed / 1e6).toFixed(2)}M`
    if (parsed >= 1e3) return `$${(parsed / 1e3).toFixed(2)}K`
    return `$${parsed.toFixed(6)}`
  }

  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`
  }

  const getPriceChangeColor = (change: string) => {
    const parsed = parseFloat(change)
    if (parsed > 0) return 'text-green-600'
    if (parsed < 0) return 'text-red-600'
    return 'text-gray-600'
  }

  const getPriceChangeIcon = (change: string) => {
    const parsed = parseFloat(change)
    if (parsed > 0) return <TrendingUp className="w-4 h-4" />
    if (parsed < 0) return <TrendingDown className="w-4 h-4" />
    return null
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Token Not Found</CardTitle>
            <CardDescription>
              The requested token could not be found.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/explorer">
              <Button className="w-full">
                Back to Explorer
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Back Button */}
        <Link href="/explorer" className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Explorer
        </Link>

        {/* Token Header */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Token Info */}
              <div className="flex items-center gap-4">
                {token.logoUrl ? (
                  <img
                    src={token.logoUrl}
                    alt={token.symbol}
                    className="w-16 h-16 rounded-full"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
                    <span className="text-2xl font-bold">{token.symbol.slice(0, 2)}</span>
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h1 className="text-3xl font-bold">{token.name}</h1>
                    <Badge variant="outline">{token.symbol}</Badge>
                    {token.isBoosted && (
                      <Badge variant="secondary" className="flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        Boosted
                      </Badge>
                    )}
                  </div>
                  <p className="text-gray-600 dark:text-gray-300 font-mono text-sm">
                    {formatAddress(token.mintAddress)}
                  </p>
                </div>
              </div>

              {/* Price Info */}
              <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Price</p>
                  <p className="text-2xl font-bold">{formatNumber(token.price)}</p>
                  <div className={`flex items-center gap-1 text-sm ${getPriceChangeColor(token.priceChange24h)}`}>
                    {getPriceChangeIcon(token.priceChange24h)}
                    {token.priceChange24h}%
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Market Cap</p>
                  <p className="text-xl font-semibold">{formatNumber(token.marketCap)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">24h Volume</p>
                  <p className="text-xl font-semibold">{formatNumber(token.volume24h)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Liquidity</p>
                  <p className="text-xl font-semibold">{formatNumber(token.liquidity)}</p>
                </div>
              </div>
            </div>

            {token.description && (
              <div className="mt-6">
                <p className="text-gray-700 dark:text-gray-300">{token.description}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Token Details Tabs */}
        <Tabs defaultValue="trade" className="space-y-6">
          <TabsList>
            <TabsTrigger value="trade">Trade</TabsTrigger>
            <TabsTrigger value="chart">Chart</TabsTrigger>
            <TabsTrigger value="trades">Recent Trades</TabsTrigger>
            <TabsTrigger value="boost">Boost Token</TabsTrigger>
            <TabsTrigger value="info">Token Info</TabsTrigger>
          </TabsList>

          <TabsContent value="chart" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Price Chart</CardTitle>
                  <div className="flex gap-2">
                    {(['1m', '5m', '1h'] as const).map((interval) => (
                      <Button
                        key={interval}
                        variant={chartInterval === interval ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setChartInterval(interval)}
                      >
                        {interval === '1m' ? '1 Minute' : interval === '5m' ? '5 Minutes' : '1 Hour'}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {chartData ? (
                  <div className="h-64 flex items-center justify-center text-gray-500">
                    Chart visualization would go here
                    <br />
                    <small>Data points: {chartData.data.length}</small>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-500">
                    Loading chart data...
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trades" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Recent Trades</CardTitle>
              </CardHeader>
              <CardContent>
                {token.recentTrades.length > 0 ? (
                  <div className="space-y-2">
                    {token.recentTrades.map((trade) => (
                      <div key={trade.id} className="flex justify-between items-center p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <Badge variant={trade.side === 'buy' ? 'default' : 'secondary'}>
                            {trade.side.toUpperCase()}
                          </Badge>
                          <div>
                            <p className="font-semibold">{formatNumber(trade.amountOut)} {token.symbol}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                              at {formatNumber(trade.price)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            {formatAddress(trade.buyerWallet)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(trade.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">No recent trades</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trade" className="space-y-4">
            <TradingInterface token={token} />
          </TabsContent>

          <TabsContent value="boost" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  Boost Your Token
                </CardTitle>
                <CardDescription>
                  Promote your token to appear higher in rankings and attract more visibility
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BoostCreator token={token} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="info" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Token Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-300">Contract Address</span>
                    <span className="font-mono text-sm">{formatAddress(token.mintAddress)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-300">Symbol</span>
                    <span>{token.symbol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-300">Decimals</span>
                    <span>{token.decimals}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-300">Total Supply</span>
                    <span>{parseFloat(token.supply).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-300">Status</span>
                    <Badge variant={token.status === 'LIVE' ? 'default' : 'secondary'}>
                      {token.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Links</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Button variant="outline" className="w-full justify-start" asChild>
                      <a
                        href={`https://solscan.io/token/${token.mintAddress}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        View on Solscan
                      </a>
                    </Button>
                    {token.bannerUrl && (
                      <Button variant="outline" className="w-full justify-start" asChild>
                        <a href={token.bannerUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Banner Image
                        </a>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

// Boost Creator Component
function BoostCreator({ token }: { token: TokenDetail }) {
  const [durationHours, setDurationHours] = useState(24)
  const [pricing, setPricing] = useState<any>(null)
  const [boostData, setBoostData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<'form' | 'payment' | 'confirming' | 'complete'>('form')

  useEffect(() => {
    fetchPricing()
  }, [])

  const fetchPricing = async () => {
    try {
      const response = await fetch('/api/boosts/pricing')
      const data = await response.json()
      setPricing(data)
    } catch (error) {
      console.error('Failed to fetch pricing:', error)
    }
  }

  const handleCreateBoost = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/boosts/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mintAddress: token.mintAddress,
          durationHours,
        }),
      })

      const data = await response.json()
      setBoostData(data)
      setStep('payment')
    } catch (error) {
      console.error('Failed to create boost:', error)
      alert('Failed to create boost. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmBoost = async () => {
    if (!boostData) return

    setStep('confirming')
    // In a real implementation, this would:
    // 1. Use wallet adapter to send SOL transaction
    // 2. Include the boostId as memo
    // 3. Call /api/boosts/confirm with the signature

    alert('Boost confirmation would happen here with wallet integration')
    setStep('complete')
  }

  const calculateCost = () => {
    if (!pricing) return 0
    return pricing.basePricePerHour * durationHours + pricing.fee
  }

  if (token.isBoosted) {
    return (
      <div className="text-center py-8">
        <Zap className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">Token Already Boosted</h3>
        <p className="text-gray-600 dark:text-gray-300">
          This token already has an active boost. You can create a new boost after the current one expires.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {step === 'form' && (
        <>
          {pricing && (
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">Boost Pricing</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600 dark:text-gray-300">Base Price:</span>
                  <span className="ml-2 font-semibold">{pricing.basePricePerHour} SOL/hour</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-300">Fee:</span>
                  <span className="ml-2 font-semibold">{pricing.fee} SOL</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-300">Min Duration:</span>
                  <span className="ml-2 font-semibold">{pricing.minDurationHours} hours</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-300">Max Duration:</span>
                  <span className="ml-2 font-semibold">{pricing.maxDurationHours} hours</span>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="duration">Boost Duration (hours)</Label>
              <Input
                id="duration"
                type="number"
                min={pricing?.minDurationHours || 1}
                max={pricing?.maxDurationHours || 168}
                value={durationHours}
                onChange={(e) => setDurationHours(parseInt(e.target.value) || 1)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Total Cost</Label>
              <div className="mt-1 p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4" />
                  <span className="font-semibold">{calculateCost().toFixed(3)} SOL</span>
                </div>
              </div>
            </div>
          </div>

          <Button
            onClick={handleCreateBoost}
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Creating Boost...' : 'Create Boost'}
          </Button>
        </>
      )}

      {step === 'payment' && boostData && (
        <div className="space-y-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Payment Required</h4>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Send exactly <strong>{boostData.exactAmountSol} SOL</strong> to the treasury address below.
              Include the reference ID as a memo in your transaction.
            </p>

            <div className="space-y-2">
              <div>
                <Label>Treasury Address</Label>
                <div className="mt-1 p-2 bg-white dark:bg-gray-800 rounded font-mono text-sm break-all">
                  {boostData.treasuryAddress}
                </div>
              </div>
              <div>
                <Label>Reference/Memo</Label>
                <div className="mt-1 p-2 bg-white dark:bg-gray-800 rounded font-mono text-sm">
                  {boostData.reference}
                </div>
              </div>
              <div>
                <Label>Amount</Label>
                <div className="mt-1 p-2 bg-white dark:bg-gray-800 rounded font-semibold">
                  {boostData.exactAmountSol} SOL
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setStep('form')}
              className="flex-1"
            >
              Back
            </Button>
            <Button
              onClick={handleConfirmBoost}
              className="flex-1"
            >
              I've Sent the Payment
            </Button>
          </div>
        </div>
      )}

      {step === 'confirming' && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold mb-2">Confirming Payment</h3>
          <p className="text-gray-600 dark:text-gray-300">
            Verifying your transaction on the Solana blockchain...
          </p>
        </div>
      )}

      {step === 'complete' && (
        <div className="text-center py-8">
          <div className="text-green-600 mb-4">
            <Zap className="w-12 h-12 mx-auto" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Boost Activated!</h3>
          <p className="text-gray-600 dark:text-gray-300">
            Your token is now boosted and will appear higher in rankings.
          </p>
        </div>
      )}
    </div>
  )
}

// Trading Interface Component
function TradingInterface({ token }: { token: TokenDetail }) {
  const { publicKey, signTransaction, sendTransaction } = useWallet()
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [amount, setAmount] = useState('')
  const [quote, setQuote] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [trading, setTrading] = useState(false)

  const fetchQuote = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      setQuote(null)
      return
    }

    try {
      const response = await fetch(
        `/api/trade/quote?mint=${token.mintAddress}&side=${side}&amount=${parseFloat(amount)}`
      )
      const data = await response.json()
      setQuote(data)
    } catch (error) {
      console.error('Failed to fetch quote:', error)
      setQuote(null)
    }
  }

  useEffect(() => {
    const timeoutId = setTimeout(fetchQuote, 300) // Debounce
    return () => clearTimeout(timeoutId)
  }, [amount, side, token.mintAddress])

  const handleTrade = async () => {
    if (!publicKey || !quote) return

    setTrading(true)
    try {
      // Build transaction
      const buildResponse = await fetch('/api/trade/build', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mint: token.mintAddress,
          side,
          amount: parseFloat(amount),
          wallet: publicKey.toBase58(),
        }),
      })

      const buildData = await buildResponse.json()

      if (!signTransaction) {
        throw new Error('Wallet does not support transaction signing')
      }

      // Deserialize and sign transaction
      const txBuffer = Buffer.from(buildData.transactionBase64, 'base64')
      const transaction = VersionedTransaction.deserialize(txBuffer)
      const signedTx = await signTransaction(transaction)

      // Send transaction
      const signature = await sendTransaction(signedTx)

      // Confirm trade
      await fetch('/api/trade/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mint: token.mintAddress,
          signature,
          side,
          amountIn: side === 'buy' ? quote.inputAmount : parseFloat(amount),
          amountOut: side === 'buy' ? quote.outputAmount : quote.inputAmount,
          price: quote.price,
        }),
      })

      // Reset form
      setAmount('')
      setQuote(null)
      alert('Trade completed successfully!')

    } catch (error: any) {
      console.error('Trade failed:', error)
      alert(`Trade failed: ${error.message}`)
    } finally {
      setTrading(false)
    }
  }

  const switchSide = () => {
    setSide(side === 'buy' ? 'sell' : 'buy')
    setAmount('')
    setQuote(null)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Trading Card */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowUpDown className="w-5 h-5" />
            Trade {token.symbol}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Side Selection */}
          <div className="flex gap-2">
            <Button
              variant={side === 'buy' ? 'default' : 'outline'}
              onClick={() => setSide('buy')}
              className="flex-1"
            >
              Buy
            </Button>
            <Button
              variant={side === 'sell' ? 'default' : 'outline'}
              onClick={() => setSide('sell')}
              className="flex-1"
            >
              Sell
            </Button>
          </div>

          {/* Amount Input */}
          <div>
            <Label htmlFor="amount">
              Amount {side === 'buy' ? 'in SOL' : `in ${token.symbol}`}
            </Label>
            <Input
              id="amount"
              type="number"
              placeholder={side === 'buy' ? '0.1' : '1000'}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              step="any"
              min="0"
            />
          </div>

          {/* Quote Display */}
          {quote && (
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span>You Pay:</span>
                <span className="font-semibold">
                  {quote.inputAmount.toFixed(4)} {side === 'buy' ? 'SOL' : token.symbol}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>You Receive:</span>
                <span className="font-semibold">
                  {quote.outputAmount.toFixed(4)} {side === 'buy' ? token.symbol : 'SOL'}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Price:</span>
                <span>{quote.price.toFixed(6)} SOL/{token.symbol}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Fee:</span>
                <span>{quote.fee.toFixed(4)} SOL</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Minimum Received:</span>
                <span>{quote.minimumReceived?.toFixed(4)} {side === 'buy' ? token.symbol : 'SOL'}</span>
              </div>
            </div>
          )}

          {/* Trade Button */}
          <Button
            onClick={handleTrade}
            disabled={!publicKey || !quote || trading}
            className="w-full"
            size="lg"
          >
            {trading ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : !publicKey ? (
              'Connect Wallet'
            ) : (
              `${side === 'buy' ? 'Buy' : 'Sell'} ${token.symbol}`
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Chart Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Live Chart</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
            <div className="text-center text-gray-500">
              <TrendingUp className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm">Chart updates every 2s</p>
              <p className="text-xs mt-1">
                Price: {token.price ? `$${parseFloat(token.price).toFixed(6)}` : 'Loading...'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}