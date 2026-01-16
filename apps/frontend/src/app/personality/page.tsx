'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Brain, MessageSquare, TestTube, Save } from 'lucide-react'
import { Label } from '@/components/ui/label'

interface PersonalityPreset {
  id: string
  name: string
  description: string
  systemPrompt: string
  rulesJson: Record<string, any>
  exampleInputs: string[]
}

interface Project {
  id: string
  name: string
  description?: string
}

export default function PersonalityPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<Project[]>([])
  const [presets, setPresets] = useState<PersonalityPreset[]>([])
  const [selectedProject, setSelectedProject] = useState('')
  const [selectedPreset, setSelectedPreset] = useState('')
  const [customPrompt, setCustomPrompt] = useState('')
  const [testInput, setTestInput] = useState('')
  const [testResponse, setTestResponse] = useState('')
  const [loading, setLoading] = useState(false)
  const [testing, setTesting] = useState(false)
  const [step, setStep] = useState<'select' | 'customize' | 'test' | 'complete'>('select')

  useEffect(() => {
    fetchProjects()
    fetchPresets()
  }, [])

  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/projects')
      const data = await response.json()
      setProjects(data.projects || [])
    } catch (error) {
      console.error('Failed to fetch projects:', error)
    }
  }

  const fetchPresets = async () => {
    try {
      const response = await fetch('/api/personality/presets')
      const data = await response.json()
      setPresets(data.presets || [])
    } catch (error) {
      console.error('Failed to fetch presets:', error)
    }
  }

  const handlePresetSelect = (presetId: string) => {
    setSelectedPreset(presetId)
    const preset = presets.find(p => p.id === presetId)
    if (preset) {
      setCustomPrompt(preset.systemPrompt)
    }
    setStep('customize')
  }

  const handleCreatePersonality = async () => {
    if (!selectedProject || !selectedPreset) return

    setLoading(true)
    try {
      const response = await fetch('/api/personality/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId: selectedProject,
          preset: selectedPreset,
          customPrompt: customPrompt.trim() || undefined,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setStep('test')
      } else {
        alert(data.error || 'Failed to create personality')
      }
    } catch (error) {
      console.error('Failed to create personality:', error)
      alert('Failed to create personality')
    } finally {
      setLoading(false)
    }
  }

  const handleTestPersonality = async () => {
    if (!testInput.trim()) return

    setTesting(true)
    try {
      // For now, we'll test with a temporary personality ID
      // In a real implementation, we'd get this from the created personality
      const response = await fetch('/api/personality/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalityId: 'temp-id', // This would be the actual ID
          input: testInput,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setTestResponse(data.response)
      } else {
        setTestResponse('Error: ' + (data.error || 'Failed to test personality'))
      }
    } catch (error) {
      console.error('Failed to test personality:', error)
      setTestResponse('Error: Failed to test personality')
    } finally {
      setTesting(false)
    }
  }

  const currentPreset = presets.find(p => p.id === selectedPreset)

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            🧠 AI Personality Builder
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Create custom AI personalities for your Telegram bots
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
            <span className={step === 'select' ? 'font-semibold text-purple-600' : ''}>Choose Preset</span>
            <span className={step === 'customize' ? 'font-semibold text-purple-600' : ''}>Customize</span>
            <span className={step === 'test' ? 'font-semibold text-purple-600' : ''}>Test</span>
            <span className={step === 'complete' ? 'font-semibold text-purple-600' : ''}>Complete</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-purple-600 h-2 rounded-full transition-all duration-300"
              style={{
                width: step === 'select' ? '25%' :
                       step === 'customize' ? '50%' :
                       step === 'test' ? '75%' : '100%'
              }}
            ></div>
          </div>
        </div>

        {/* Step 1: Project & Preset Selection */}
        {step === 'select' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Select Project</CardTitle>
                <CardDescription>Choose the project for this personality</CardDescription>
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
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Choose Personality Preset</CardTitle>
                <CardDescription>Select a base personality to customize</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {presets.map(preset => (
                    <Card
                      key={preset.id}
                      className={`cursor-pointer transition-all hover:shadow-md ${
                        selectedPreset === preset.id ? 'ring-2 ring-purple-500' : ''
                      }`}
                      onClick={() => handlePresetSelect(preset.id)}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-lg">{preset.name}</CardTitle>
                          {selectedPreset === preset.id && (
                            <Badge variant="default">Selected</Badge>
                          )}
                        </div>
                        <CardDescription>{preset.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="text-sm text-gray-600 dark:text-gray-300">
                          <strong>Examples:</strong> {preset.exampleInputs.slice(0, 2).join(', ')}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 2: Customization */}
        {step === 'customize' && currentPreset && (
          <Card>
            <CardHeader>
              <CardTitle>Customize {currentPreset.name}</CardTitle>
              <CardDescription>Modify the system prompt to fit your needs</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="systemPrompt">System Prompt</Label>
                <Textarea
                  id="systemPrompt"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Enter custom system prompt..."
                  className="mt-1 min-h-[200px] font-mono text-sm"
                />
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Personality Rules</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {Object.entries(currentPreset.rulesJson).map(([key, value]) => (
                    <div key={key}>
                      <span className="font-medium">{key}:</span> {String(value)}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep('select')}>
                  Back
                </Button>
                <Button onClick={handleCreatePersonality} disabled={loading} className="flex-1">
                  {loading ? 'Creating...' : 'Create Personality'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Testing */}
        {step === 'test' && currentPreset && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TestTube className="w-5 h-5" />
                  Test Your Personality
                </CardTitle>
                <CardDescription>See how your AI personality responds</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="testInput">Test Input</Label>
                  <Input
                    id="testInput"
                    value={testInput}
                    onChange={(e) => setTestInput(e.target.value)}
                    placeholder="Enter a message to test..."
                    className="mt-1"
                  />
                </div>

                <Button
                  onClick={handleTestPersonality}
                  disabled={testing || !testInput.trim()}
                  className="w-full"
                >
                  {testing ? 'Testing...' : 'Test Personality'}
                </Button>

                {testResponse && (
                  <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                    <h4 className="font-semibold mb-2">AI Response:</h4>
                    <p className="text-gray-700 dark:text-gray-300">{testResponse}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep('customize')}>
                Back to Edit
              </Button>
              <Button onClick={() => setStep('complete')} className="flex-1">
                Complete Setup
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Complete */}
        {step === 'complete' && (
          <Card>
            <CardHeader className="text-center">
              <div className="text-green-600 mb-4">
                <Brain className="w-12 h-12 mx-auto" />
              </div>
              <CardTitle>Personality Created!</CardTitle>
              <CardDescription>
                Your AI personality is ready to use with Telegram bots
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <p className="text-green-800 dark:text-green-200">
                  ✅ Personality "{currentPreset?.name}" created successfully
                </p>
                <p className="text-sm text-green-600 dark:text-green-300 mt-2">
                  You can now assign this personality to your Telegram bots in the bot management section.
                </p>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => router.push('/bots')}>
                  Manage Bots
                </Button>
                <Button onClick={() => router.push('/')}>
                  Back to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}