'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ArrowLeft, Bot, MessageSquare, Settings, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react'
import { Label } from '@/components/ui/label'

interface Project {
  id: string
  name: string
  description?: string
}

interface Personality {
  id: string
  preset: string
  systemPrompt: string
}

interface TelegramBot {
  id: string
  botUsername: string
  status: 'active' | 'inactive' | 'suspended'
  personality?: {
    id: string
    preset: string
  }
  createdAt: string
}

type SetupStep = 'select-project' | 'get-token' | 'configure' | 'test' | 'complete'

export default function BotsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [personalities, setPersonalities] = useState<Personality[]>([])
  const [bots, setBots] = useState<TelegramBot[]>([])
  const [currentStep, setCurrentStep] = useState<SetupStep>('select-project')
  const [selectedProject, setSelectedProject] = useState('')
  const [botToken, setBotToken] = useState('')
  const [selectedPersonality, setSelectedPersonality] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchProjects()
    fetchBots()
  }, [])

  useEffect(() => {
    if (selectedProject) {
      fetchPersonalities()
    }
  }, [selectedProject])

  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/projects')
      const data = await response.json()
      setProjects(data.projects || [])
    } catch (error) {
      console.error('Failed to fetch projects:', error)
    }
  }

  const fetchPersonalities = async () => {
    try {
      const response = await fetch(`/api/personality/project/${selectedProject}`)
      const data = await response.json()
      setPersonalities(data.personality ? [data.personality] : [])
    } catch (error) {
      console.error('Failed to fetch personalities:', error)
    }
  }

  const fetchBots = async () => {
    try {
      // This would need to be implemented - for now we'll show empty
      setBots([])
    } catch (error) {
      console.error('Failed to fetch bots:', error)
    }
  }

  const handleCreateBot = async () => {
    if (!selectedProject || !botToken) return

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/telegram/bots/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId: selectedProject,
          botToken: botToken.trim(),
          personalityId: selectedPersonality || undefined,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setCurrentStep('test')
        await fetchBots() // Refresh bots list
      } else {
        setError(data.error || 'Failed to create bot')
      }
    } catch (error: any) {
      setError(error.message || 'Failed to create bot')
    } finally {
      setLoading(false)
    }
  }

  const getBotTokenInstructions = () => (
    <div className="space-y-4">
      <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-lg">
        <h3 className="text-lg font-semibold mb-4">How to Get Your Bot Token</h3>
        <ol className="list-decimal list-inside space-y-3 text-sm">
          <li>
            Open Telegram and search for <strong>@BotFather</strong>
          </li>
          <li>
            Start a chat with BotFather and send <code className="bg-gray-200 dark:bg-gray-700 px-1 rounded">/newbot</code>
          </li>
          <li>
            Follow the prompts to:
            <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
              <li>Give your bot a name</li>
              <li>Give your bot a username (must end with 'bot')</li>
            </ul>
          </li>
          <li>
            BotFather will send you an <strong>API Token</strong> - copy it below
          </li>
        </ol>

        <Alert className="mt-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Important:</strong> Keep your bot token secure and never share it publicly.
            Anyone with your token can control your bot.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            🤖 Telegram Bot Manager
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Create and manage AI-powered Telegram bots
          </p>
        </div>

        {/* Back Button */}
        <Link href="/" className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300 mb-2">
            <span className={currentStep === 'select-project' ? 'font-semibold text-green-600' : ''}>Select Project</span>
            <span className={currentStep === 'get-token' ? 'font-semibold text-green-600' : ''}>Get Token</span>
            <span className={currentStep === 'configure' ? 'font-semibold text-green-600' : ''}>Configure</span>
            <span className={currentStep === 'test' ? 'font-semibold text-green-600' : ''}>Test</span>
            <span className={currentStep === 'complete' ? 'font-semibold text-green-600' : ''}>Complete</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full transition-all duration-300"
              style={{
                width: currentStep === 'select-project' ? '20%' :
                       currentStep === 'get-token' ? '40%' :
                       currentStep === 'configure' ? '60%' :
                       currentStep === 'test' ? '80%' : '100%'
              }}
            ></div>
          </div>
        </div>

        {/* Existing Bots */}
        {bots.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Your Bots</CardTitle>
              <CardDescription>Manage your existing Telegram bots</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {bots.map(bot => (
                  <div key={bot.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Bot className="w-8 h-8 text-green-600" />
                      <div>
                        <p className="font-semibold">@{bot.botUsername}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          Status: <Badge variant={bot.status === 'active' ? 'default' : 'secondary'}>
                            {bot.status}
                          </Badge>
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      <Settings className="w-4 h-4 mr-2" />
                      Manage
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Setup Flow */}
        <div className="space-y-6">
          {/* Step 1: Select Project */}
          {currentStep === 'select-project' && (
            <Card>
              <CardHeader>
                <CardTitle>Select Project</CardTitle>
                <CardDescription>Choose the project for your new bot</CardDescription>
              </CardHeader>
              <CardContent>
                <Select value={selectedProject} onValueChange={setSelectedProject}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map(project => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={() => setCurrentStep('get-token')}
                  disabled={!selectedProject}
                  className="w-full mt-4"
                >
                  Next: Get Bot Token
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Get Bot Token */}
          {currentStep === 'get-token' && (
            <Card>
              <CardHeader>
                <CardTitle>Get Bot Token from Telegram</CardTitle>
                <CardDescription>Follow these steps to create a bot and get its token</CardDescription>
              </CardHeader>
              <CardContent>
                {getBotTokenInstructions()}

                <div className="mt-6">
                  <Label htmlFor="botToken">Bot Token</Label>
                  <Input
                    id="botToken"
                    type="password"
                    value={botToken}
                    onChange={(e) => setBotToken(e.target.value)}
                    placeholder="1234567890:ABCdefGHIjklMNOpqrsTUVwxyz..."
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Your bot token will be encrypted and stored securely
                  </p>
                </div>

                <div className="flex gap-3 mt-6">
                  <Button variant="outline" onClick={() => setCurrentStep('select-project')}>
                    Back
                  </Button>
                  <Button
                    onClick={() => setCurrentStep('configure')}
                    disabled={!botToken.trim()}
                    className="flex-1"
                  >
                    Next: Configure Bot
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Configure Bot */}
          {currentStep === 'configure' && (
            <Card>
              <CardHeader>
                <CardTitle>Configure Your Bot</CardTitle>
                <CardDescription>Choose a personality and finalize settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>AI Personality (Optional)</Label>
                  <Select value={selectedPersonality} onValueChange={setSelectedPersonality}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Choose a personality for your bot" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">No personality (basic bot)</SelectItem>
                      {personalities.map(personality => (
                        <SelectItem key={personality.id} value={personality.id}>
                          {personality.preset} - {personality.systemPrompt.substring(0, 50)}...
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {personalities.length === 0 && (
                    <p className="text-sm text-gray-500 mt-2">
                      No personalities found. <Link href="/personality" className="text-blue-600 hover:underline">Create one first</Link>
                    </p>
                  )}
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setCurrentStep('get-token')}>
                    Back
                  </Button>
                  <Button
                    onClick={handleCreateBot}
                    disabled={loading}
                    className="flex-1"
                  >
                    {loading ? 'Creating Bot...' : 'Create Bot'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 4: Test Bot */}
          {currentStep === 'test' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  Bot Created Successfully!
                </CardTitle>
                <CardDescription>Test your bot and see it in action</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert>
                  <MessageSquare className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Next Steps:</strong>
                    <ol className="list-decimal list-inside mt-2 space-y-1">
                      <li>Open Telegram and search for your bot</li>
                      <li>Send "/start" to initialize the conversation</li>
                      <li>Try sending messages to test the AI personality</li>
                      <li>Use "/help" to see available commands</li>
                    </ol>
                  </AlertDescription>
                </Alert>

                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Bot Features:</h4>
                  <ul className="text-sm space-y-1">
                    <li>• AI-powered conversations (if personality configured)</li>
                    <li>• Rate limiting: 10 messages per minute per user</li>
                    <li>• Commands: /start, /help, /personality, /stats</li>
                    <li>• Automatic response based on personality rules</li>
                  </ul>
                </div>

                <Button onClick={() => setCurrentStep('complete')} className="w-full">
                  Complete Setup
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 5: Complete */}
          {currentStep === 'complete' && (
            <Card>
              <CardHeader className="text-center">
                <div className="text-green-600 mb-4">
                  <Bot className="w-12 h-12 mx-auto" />
                </div>
                <CardTitle>Setup Complete!</CardTitle>
                <CardDescription>
                  Your AI-powered Telegram bot is ready to use
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center space-y-4">
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                  <p className="text-green-800 dark:text-green-200">
                    ✅ Telegram bot setup completed successfully!
                  </p>
                  <p className="text-sm text-green-600 dark:text-green-300 mt-2">
                    Your bot is now running and ready to engage with users using AI personality.
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => window.open('https://t.me/your_bot_here', '_blank')}>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Open in Telegram
                  </Button>
                  <Button onClick={() => window.location.reload()}>
                    Create Another Bot
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}