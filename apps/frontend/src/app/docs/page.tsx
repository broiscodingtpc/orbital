import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ArrowRight,
  CheckCircle,
  Coins,
  Brain,
  Bot,
  BarChart3,
  Zap,
  Upload,
  Settings,
  MessageSquare,
  Rocket,
  ExternalLink,
  FileText,
  Users,
  Star
} from 'lucide-react'

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      {/* Navigation */}
      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">O</span>
            </div>
            <span className="text-xl font-bold">ORBITAL</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/landing" className="text-slate-300 hover:text-white transition-colors">
              Home
            </Link>
            <Link href="/explorer" className="text-slate-300 hover:text-white transition-colors">
              Explorer
            </Link>
            <Button asChild>
              <Link href="/launch">Get Started</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="py-16 px-4">
        <div className="container mx-auto text-center max-w-4xl">
          <Badge variant="secondary" className="mb-6 bg-purple-500/20 text-purple-300 border-purple-500/30">
            📚 Documentation
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent">
            Your Complete Launch Guide
          </h1>
          <p className="text-xl text-slate-300 mb-8">
            Step-by-step instructions to launch your token, build AI personalities, and grow your community
          </p>
          <Button size="lg" className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
            <Rocket className="w-5 h-5 mr-2" />
            Start Your Journey
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </section>

      {/* Main Content */}
      <section className="pb-20 px-4">
        <div className="container mx-auto max-w-4xl">
          <Tabs defaultValue="overview" className="space-y-8">
            <TabsList className="grid w-full grid-cols-5 bg-slate-800/50">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="launch">Launch</TabsTrigger>
              <TabsTrigger value="personality">Personality</TabsTrigger>
              <TabsTrigger value="bots">Bots</TabsTrigger>
              <TabsTrigger value="grow">Grow</TabsTrigger>
            </TabsList>

            {/* Overview */}
            <TabsContent value="overview" className="space-y-8">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-6 h-6" />
                    Welcome to ORBITAL
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Everything you need to launch and grow your token project
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <p className="text-slate-300">
                    ORBITAL is your complete toolkit for token launches and community building. Whether you're new to crypto or a seasoned project creator, our platform makes it easy to launch tokens, create intelligent AI chatbots, and grow your community.
                  </p>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <h4 className="font-semibold text-purple-300">What You'll Learn</h4>
                      <ul className="space-y-2 text-sm text-slate-400">
                        <li>• How to launch your token securely</li>
                        <li>• Creating AI personalities for your brand</li>
                        <li>• Setting up Telegram chatbots</li>
                        <li>• Trading and market analysis</li>
                        <li>• Promoting your project effectively</li>
                      </ul>
                    </div>
                    <div className="space-y-3">
                      <h4 className="font-semibold text-blue-300">Key Benefits</h4>
                      <ul className="space-y-2 text-sm text-slate-400">
                        <li>• No coding required</li>
                        <li>• Your keys stay in your wallet</li>
                        <li>• 24/7 AI community support</li>
                        <li>• Real-time market data</li>
                        <li>• Built-in growth tools</li>
                      </ul>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-lg p-6 border border-purple-500/20">
                    <h4 className="font-semibold mb-2">Quick Start Path</h4>
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold">1</div>
                        <span>Launch Token</span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">2</div>
                        <span>Build Personality</span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold">3</div>
                        <span>Setup Bot</span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-white font-bold">4</div>
                        <span>Grow & Promote</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Launch Token */}
            <TabsContent value="launch" className="space-y-8">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Coins className="w-6 h-6 text-purple-400" />
                    Step 1: Launch Your Token
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Create and deploy your token to the blockchain
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">1</div>
                      <div>
                        <h4 className="font-semibold mb-1">Connect Your Wallet</h4>
                        <p className="text-slate-400 text-sm">Make sure you have a Solana-compatible wallet like Phantom or Solflare installed and connected.</p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">2</div>
                      <div>
                        <h4 className="font-semibold mb-1">Upload Token Assets</h4>
                        <p className="text-slate-400 text-sm">Upload your token logo and optional banner image. We'll optimize them automatically.</p>
                        <div className="mt-2 p-3 bg-slate-900/50 rounded text-xs">
                          <strong>Requirements:</strong> PNG/JPG/WebP, max 10MB each
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">3</div>
                      <div>
                        <h4 className="font-semibold mb-1">Fill Token Details</h4>
                        <p className="text-slate-400 text-sm">Choose your token name, symbol, description, and supply amount.</p>
                        <div className="mt-2 space-y-1 text-xs text-slate-500">
                          <div>• Name: Up to 32 characters</div>
                          <div>• Symbol: 1-10 characters (e.g., "MYT")</div>
                          <div>• Supply: Total tokens to create</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">4</div>
                      <div>
                        <h4 className="font-semibold mb-1">Review & Launch</h4>
                        <p className="text-slate-400 text-sm">Review all details and sign the transaction to launch your token.</p>
                        <div className="mt-2 p-3 bg-green-900/20 border border-green-500/30 rounded">
                          <div className="flex items-center gap-2 text-green-400 text-sm">
                            <CheckCircle className="w-4 h-4" />
                            <span>Your private keys never leave your wallet</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-lg p-6 border border-purple-500/20">
                    <h4 className="font-semibold mb-3">What Happens Next</h4>
                    <div className="space-y-2 text-sm text-slate-400">
                      <div>• Your token gets a unique contract address</div>
                      <div>• All supply goes to your wallet</div>
                      <div>• Token appears in our explorer</div>
                      <div>• Ready for trading and community building</div>
                    </div>
                  </div>

                  <Button asChild className="w-full">
                    <Link href="/launch">
                      <Rocket className="w-5 h-5 mr-2" />
                      Start Token Launch
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Personality */}
            <TabsContent value="personality" className="space-y-8">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-6 h-6 text-blue-400" />
                    Step 2: Build AI Personality
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Create an AI character that represents your project
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">1</div>
                      <div>
                        <h4 className="font-semibold mb-1">Choose Project</h4>
                        <p className="text-slate-400 text-sm">Select which of your projects this personality will represent.</p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">2</div>
                      <div>
                        <h4 className="font-semibold mb-1">Pick Preset or Start Fresh</h4>
                        <p className="text-slate-400 text-sm">Choose from our pre-built personalities or create a custom one.</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                          <div className="p-2 bg-slate-900/50 rounded">🤝 Helpful Assistant</div>
                          <div className="p-2 bg-slate-900/50 rounded">🚀 Crypto Expert</div>
                          <div className="p-2 bg-slate-900/50 rounded">😂 Meme Lord</div>
                          <div className="p-2 bg-slate-900/50 rounded">📈 Trading Bot</div>
                          <div className="p-2 bg-slate-900/50 rounded">👥 Community Manager</div>
                          <div className="p-2 bg-slate-900/50 rounded">🎨 Custom Personality</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">3</div>
                      <div>
                        <h4 className="font-semibold mb-1">Customize Behavior</h4>
                        <p className="text-slate-400 text-sm">Edit the system prompt and adjust personality settings.</p>
                        <div className="mt-2 p-3 bg-slate-900/50 rounded text-xs">
                          <strong>Pro Tips:</strong>
                          <br />• Keep prompts clear and specific
                          <br />• Include your project's unique voice
                          <br />• Test responses before deploying
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">4</div>
                      <div>
                        <h4 className="font-semibold mb-1">Test & Save</h4>
                        <p className="text-slate-400 text-sm">Test conversations with your personality and save when ready.</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-lg p-6 border border-blue-500/20">
                    <h4 className="font-semibold mb-3">Personality Examples</h4>
                    <div className="space-y-3 text-sm">
                      <div>
                        <strong className="text-blue-300">User:</strong> What is this project about?<br />
                        <strong className="text-purple-300">Bot:</strong> We're building the future of decentralized community engagement with AI-powered assistants that truly understand and represent your project's vision!
                      </div>
                      <div>
                        <strong className="text-blue-300">User:</strong> When mainnet launch?<br />
                        <strong className="text-purple-300">Bot:</strong> We're working hard to bring you the best possible product. Stay tuned to our announcements for the latest updates! 🚀
                      </div>
                    </div>
                  </div>

                  <Button asChild className="w-full">
                    <Link href="/personality">
                      <Brain className="w-5 h-5 mr-2" />
                      Build Personality
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Bots */}
            <TabsContent value="bots" className="space-y-8">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="w-6 h-6 text-green-400" />
                    Step 3: Setup Telegram Bot
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Deploy your AI personality as a Telegram chatbot
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">1</div>
                      <div>
                        <h4 className="font-semibold mb-1">Create Telegram Bot</h4>
                        <p className="text-slate-400 text-sm">Follow our step-by-step guide to create a bot with Telegram's BotFather.</p>
                        <div className="mt-2 p-3 bg-slate-900/50 rounded text-xs">
                          <strong>Steps:</strong>
                          <br />1. Message @BotFather on Telegram
                          <br />2. Send "/newbot"
                          <br />3. Choose name and username
                          <br />4. Copy the API token
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">2</div>
                      <div>
                        <h4 className="font-semibold mb-1">Select Project & Personality</h4>
                        <p className="text-slate-400 text-sm">Choose which project this bot represents and which AI personality to use.</p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">3</div>
                      <div>
                        <h4 className="font-semibold mb-1">Configure Settings</h4>
                        <p className="text-slate-400 text-sm">Set rate limits, welcome messages, and other bot behaviors.</p>
                        <div className="mt-2 space-y-1 text-xs text-slate-500">
                          <div>• Rate limit: 10 messages per minute per user</div>
                          <div>• Auto-responses based on personality</div>
                          <div>• Commands: /help, /personality, /stats</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">4</div>
                      <div>
                        <h4 className="font-semibold mb-1">Deploy & Test</h4>
                        <p className="text-slate-400 text-sm">Your bot goes live and starts engaging with your community.</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-lg p-6 border border-green-500/20">
                    <h4 className="font-semibold mb-3">Bot Capabilities</h4>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <h5 className="font-medium text-green-300 mb-2">🤖 AI Features</h5>
                        <ul className="space-y-1 text-slate-400">
                          <li>• Natural conversation</li>
                          <li>• Context awareness</li>
                          <li>• Personality consistency</li>
                          <li>• Custom responses</li>
                        </ul>
                      </div>
                      <div>
                        <h5 className="font-medium text-blue-300 mb-2">⚙️ Management</h5>
                        <ul className="space-y-1 text-slate-400">
                          <li>• Rate limiting</li>
                          <li>• Usage statistics</li>
                          <li>• Personality switching</li>
                          <li>• Message logs</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <Button asChild className="w-full">
                    <Link href="/bots">
                      <Bot className="w-5 h-5 mr-2" />
                      Setup Telegram Bot
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Grow */}
            <TabsContent value="grow" className="space-y-8">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="w-6 h-6 text-yellow-400" />
                    Step 4: Grow & Promote
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Use our tools to increase visibility and engage your community
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">1</div>
                      <div>
                        <h4 className="font-semibold mb-1">Monitor Performance</h4>
                        <p className="text-slate-400 text-sm">Use our explorer to track your token's performance and community engagement.</p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">2</div>
                      <div>
                        <h4 className="font-semibold mb-1">Boost Visibility</h4>
                        <p className="text-slate-400 text-sm">Purchase boosts to appear higher in search results and get more exposure.</p>
                        <div className="mt-2 p-3 bg-yellow-900/20 border border-yellow-500/30 rounded text-xs">
                          <strong>Starting at 0.01 SOL/hour</strong><br />
                          Higher rankings, featured placement, extended visibility
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">3</div>
                      <div>
                        <h4 className="font-semibold mb-1">Engage Community</h4>
                        <p className="text-slate-400 text-sm">Let your AI bot handle community questions and build relationships 24/7.</p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">4</div>
                      <div>
                        <h4 className="font-semibold mb-1">Trade & Analyze</h4>
                        <p className="text-slate-400 text-sm">Monitor trading activity and use insights to improve your strategy.</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-lg p-6 border border-yellow-500/20">
                    <h4 className="font-semibold mb-3">Growth Strategies</h4>
                    <div className="grid md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <h5 className="font-medium text-yellow-300 mb-2">📊 Analytics</h5>
                        <p className="text-slate-400">Track engagement, trading volume, and community growth</p>
                      </div>
                      <div>
                        <h5 className="font-medium text-orange-300 mb-2">🚀 Promotion</h5>
                        <p className="text-slate-400">Strategic boosting and community partnerships</p>
                      </div>
                      <div>
                        <h5 className="font-medium text-red-300 mb-2">🤝 Community</h5>
                        <p className="text-slate-400">AI-powered engagement and relationship building</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button asChild className="flex-1">
                      <Link href="/explorer">
                        <BarChart3 className="w-5 h-5 mr-2" />
                        View Explorer
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="flex-1">
                      <Link href="/boosts">
                        <Star className="w-5 h-5 mr-2" />
                        Get Boosted
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <div className="grid md:grid-cols-2 gap-6">
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button asChild variant="outline" className="w-full justify-start">
                      <Link href="/launch">
                        <Rocket className="w-4 h-4 mr-2" />
                        Launch New Token
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="w-full justify-start">
                      <Link href="/personality">
                        <Brain className="w-4 h-4 mr-2" />
                        Create Personality
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="w-full justify-start">
                      <Link href="/bots">
                        <Bot className="w-4 h-4 mr-2" />
                        Setup Bot
                      </Link>
                    </Button>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-lg">Resources</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button variant="outline" className="w-full justify-start">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      API Documentation
                    </Button>
                    <Button variant="outline" className="w-full justify-start">
                      <Users className="w-4 h-4 mr-2" />
                      Community Discord
                    </Button>
                    <Button variant="outline" className="w-full justify-start">
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Support Chat
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </div>
  )
}