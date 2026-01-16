import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Rocket,
  Users,
  Zap,
  Brain,
  BarChart3,
  Shield,
  ArrowRight,
  CheckCircle,
  Star,
  MessageSquare,
  TrendingUp,
  Bot,
  Coins,
  Sparkles
} from 'lucide-react'

export default function LandingPage() {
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
            <Link href="/docs" className="text-slate-300 hover:text-white transition-colors">
              Docs
            </Link>
            <Link href="/explorer" className="text-slate-300 hover:text-white transition-colors">
              Explorer
            </Link>
            <Button asChild>
              <Link href="/launch">Launch Token</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center max-w-4xl">
          <Badge variant="secondary" className="mb-6 bg-purple-500/20 text-purple-300 border-purple-500/30">
             Token Launch Platform
          </Badge>
          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent">
            Launch Tokens & Build AI Communities
          </h1>
          <p className="text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
            Create your token, set up intelligent chatbots, and grow your community with AI-powered conversations. Everything you need in one place.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-lg px-8 py-6">
              <Rocket className="w-5 h-5 mr-2" />
              Start Launching
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button size="lg" variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800 text-lg px-8 py-6">
              <BarChart3 className="w-5 h-5 mr-2" />
              View Explorer
            </Button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 bg-slate-900/50">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-slate-400 text-lg">Four simple steps to launch your project</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Coins className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Create Token</h3>
              <p className="text-slate-400">Design your token with custom name, symbol, and supply</p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Build Personality</h3>
              <p className="text-slate-400">Create an AI personality that matches your brand</p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bot className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Setup Bot</h3>
              <p className="text-slate-400">Deploy AI-powered chatbots to Telegram</p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Grow & Promote</h3>
              <p className="text-slate-400">Boost visibility and engage your community</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Everything You Need</h2>
            <p className="text-slate-400 text-lg">Complete toolkit for token launches and community building</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center mb-4">
                  <Rocket className="w-6 h-6 text-purple-400" />
                </div>
                <CardTitle>One-Click Launch</CardTitle>
                <CardDescription className="text-slate-400">
                  Launch your token instantly with beautiful metadata and images
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mb-4">
                  <Brain className="w-6 h-6 text-blue-400" />
                </div>
                <CardTitle>AI Personalities</CardTitle>
                <CardDescription className="text-slate-400">
                  Create unique AI personalities that engage your community naturally
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center mb-4">
                  <Bot className="w-6 h-6 text-green-400" />
                </div>
                <CardTitle>Smart Chatbots</CardTitle>
                <CardDescription className="text-slate-400">
                  Deploy intelligent bots that handle conversations 24/7
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center mb-4">
                  <BarChart3 className="w-6 h-6 text-yellow-400" />
                </div>
                <CardTitle>Live Explorer</CardTitle>
                <CardDescription className="text-slate-400">
                  Real-time token analytics and market data tracking
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <div className="w-12 h-12 bg-pink-500/20 rounded-lg flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-pink-400" />
                </div>
                <CardTitle>Growth Tools</CardTitle>
                <CardDescription className="text-slate-400">
                  Built-in promotion tools to grow your token community
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-orange-400" />
                </div>
                <CardTitle>Secure & Private</CardTitle>
                <CardDescription className="text-slate-400">
                  Your keys never leave your wallet. Complete privacy protection.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Explorer Preview */}
      <section className="py-20 px-4 bg-slate-900/50">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Discover New Projects</h2>
            <p className="text-slate-400 text-lg">Explore trending tokens and find your next opportunity</p>
          </div>

          <Card className="bg-slate-800/50 border-slate-700 mb-8">
            <CardContent className="p-8">
              <div className="text-center">
                <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full mx-auto mb-6 flex items-center justify-center">
                  <BarChart3 className="w-12 h-12 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-4">Live Token Explorer</h3>
                <p className="text-slate-400 mb-6 max-w-2xl mx-auto">
                  Browse real-time token data, track performance, and discover new projects. See live prices, trading volume, and community activity.
                </p>
                <Button asChild size="lg">
                  <Link href="/explorer">
                    <BarChart3 className="w-5 h-5 mr-2" />
                    Open Explorer
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Boost Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge className="mb-4 bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                 Promotion Tools
              </Badge>
              <h2 className="text-4xl font-bold mb-6">Boost Your Visibility</h2>
              <p className="text-slate-400 text-lg mb-6">
                Get your token seen by more people with our promotion system. Boosted tokens appear higher in rankings and get priority placement.
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span>Higher search rankings</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span>Featured placement</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span>Extended visibility duration</span>
                </li>
              </ul>
              <Button size="lg" className="bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700">
                <Zap className="w-5 h-5 mr-2" />
                Learn About Boosting
              </Button>
            </div>

            <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-2xl p-8 border border-yellow-500/20">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Star className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-2">Premium Visibility</h3>
                <p className="text-slate-400 mb-6">Stand out from the crowd with boosted listings</p>
                <div className="text-3xl font-bold mb-2">Starting at 0.01 SOL</div>
                <p className="text-sm text-slate-500">per hour of boosted visibility</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Personality Section */}
      <section className="py-20 px-4 bg-slate-900/50">
        <div className="container mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl p-8 border border-blue-500/20">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">AI Personality Builder</h3>
                  <p className="text-slate-400">Create unique AI characters</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <MessageSquare className="w-5 h-5 text-blue-400" />
                    <span className="font-semibold">Helpful Assistant</span>
                  </div>
                  <p className="text-sm text-slate-400">Friendly and knowledgeable responses</p>
                </div>

                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                    <span className="font-semibold">Crypto Expert</span>
                  </div>
                  <p className="text-sm text-slate-400">Specialized in blockchain knowledge</p>
                </div>

                <div className="bg-slate-800/50 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <Users className="w-5 h-5 text-green-400" />
                    <span className="font-semibold">Community Manager</span>
                  </div>
                  <p className="text-sm text-slate-400">Engages and builds community</p>
                </div>
              </div>
            </div>

            <div>
              <Badge className="mb-4 bg-blue-500/20 text-blue-300 border-blue-500/30">
                 AI-Powered
              </Badge>
              <h2 className="text-4xl font-bold mb-6">Intelligent Community Engagement</h2>
              <p className="text-slate-400 text-lg mb-6">
                Create AI personalities that engage your community naturally. From helpful assistants to crypto experts, build bots that truly represent your project.
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span>5 pre-built personality templates</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span>Fully customizable responses</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span>Real-time conversation testing</span>
                </li>
              </ul>
              <Button asChild size="lg">
                <Link href="/personality">
                  <Brain className="w-5 h-5 mr-2" />
                  Build Personality
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Frequently Asked Questions</h2>
            <p className="text-slate-400 text-lg">Everything you need to know about launching with ORBITAL</p>
          </div>

          <div className="space-y-6">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle>How much does it cost to launch a token?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400">Token launches are completely free. You only pay for optional features like boosting your token's visibility or setting up premium AI features.</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle>Are my funds secure?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400">Yes, your private keys never leave your wallet. All transactions are signed client-side and broadcast directly to the blockchain.</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle>Can I customize my AI bot's personality?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400">Absolutely! Choose from our pre-built personalities or create a completely custom one that matches your project's voice and values.</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle>How do I promote my token?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400">Use our boost system to increase visibility, engage your community through AI chatbots, and leverage our explorer for organic discovery.</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle>What blockchains are supported?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400">Currently supporting Solana with plans to expand to other major blockchains in the future.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-gradient-to-r from-purple-600 to-blue-600">
        <div className="container mx-auto text-center max-w-4xl">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Ready to Launch Your Project?
          </h2>
          <p className="text-xl mb-8 text-purple-100">
            Join thousands of projects building the future. Start your journey today.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="bg-white text-purple-600 hover:bg-gray-100 text-lg px-8 py-6">
              <Rocket className="w-5 h-5 mr-2" />
              Launch Your Token
            </Button>
            <Button size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-purple-600 text-lg px-8 py-6">
              <Link href="/docs" className="flex items-center">
                Read Documentation
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-slate-800">
        <div className="container mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center gap-2 mb-4 md:mb-0">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">O</span>
              </div>
              <span className="text-xl font-bold">ORBITAL</span>
            </div>

            <div className="flex items-center gap-6 text-sm text-slate-400">
              <Link href="/docs" className="hover:text-white transition-colors">Documentation</Link>
              <Link href="/explorer" className="hover:text-white transition-colors">Explorer</Link>
              <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
              <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-slate-800 text-center text-slate-500 text-sm">
            <p>&copy; 2024 ORBITAL. Built for the decentralized future.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}