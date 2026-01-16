'use client'

import { useState, useCallback } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { Connection } from '@solana/web3.js'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Upload, Rocket, CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { useLaunchFlow } from '@/hooks/useLaunchFlow'

type LaunchStep = 'upload' | 'form' | 'prepare' | 'sign' | 'confirm' | 'complete'

export default function LaunchPage() {
  const { publicKey, connected, signAllTransactions, sendTransaction } = useWallet()
  const [currentStep, setCurrentStep] = useState<LaunchStep>('upload')

  // Create connection for transaction sending
  const connection = new Connection(
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    'confirmed'
  )

  const {
    formData,
    setFormData,
    uploadProgress,
    launchProgress,
    launchId,
    mintAddress,
    transactions,
    isUploading,
    isPreparing,
    isConfirming,
    uploadAssets,
    prepareLaunch,
    confirmLaunch,
    reset,
  } = useLaunchFlow()

  const handleAssetUpload = useCallback(async (files: { logo?: File; banner?: File }) => {
    if (!files.logo) {
      alert('Logo is required')
      return
    }

    try {
      const result = await uploadAssets(files.logo, files.banner)
      setCurrentStep('form')
    } catch (error) {
      console.error('Upload failed:', error)
      alert('Upload failed. Please try again.')
    }
  }, [uploadAssets])

  const handlePrepareLaunch = useCallback(async () => {
    if (!formData.logoGatewayUrl) {
      alert('Please upload assets first')
      return
    }

    try {
      await prepareLaunch()
      setCurrentStep('sign')
    } catch (error) {
      console.error('Prepare failed:', error)
      alert('Launch preparation failed. Please try again.')
    }
  }, [formData.logoGatewayUrl, prepareLaunch])

  const handleSignAndSend = useCallback(async () => {
    if (!transactions || transactions.length === 0) {
      alert('No transactions to sign')
      return
    }

    if (!signAllTransactions || !sendTransaction) {
      alert('Wallet does not support transaction signing')
      return
    }

    try {
      setCurrentStep('confirm')

      // Sign all transactions
      const signedTxs = await signAllTransactions(transactions)

      // Send transactions sequentially
      const signatures: string[] = []

      for (let i = 0; i < signedTxs.length; i++) {
        const signature = await sendTransaction(signedTxs[i])
        signatures.push(signature)

        // Update progress
        launchProgress.current = ((i + 1) / signedTxs.length) * 100
      }

      // Confirm launch
      await confirmLaunch(signatures)
      setCurrentStep('complete')
    } catch (error) {
      console.error('Transaction failed:', error)
      alert('Transaction failed. Please try again.')
      setCurrentStep('sign')
    }
  }, [transactions, signAllTransactions, sendTransaction, confirmLaunch, launchProgress])

  const handleReset = useCallback(() => {
    reset()
    setCurrentStep('upload')
  }, [reset])

  if (!connected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              <Rocket className="w-6 h-6" />
              Launch Token
            </CardTitle>
            <CardDescription>
              Connect your wallet to launch your token
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <WalletMultiButton />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            🚀 Launch Your Token
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Create and deploy your token on Solana in minutes
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300 mb-2">
            <span className={currentStep === 'upload' ? 'font-semibold' : ''}>Upload Assets</span>
            <span className={currentStep === 'form' ? 'font-semibold' : ''}>Token Details</span>
            <span className={currentStep === 'prepare' ? 'font-semibold' : ''}>Prepare</span>
            <span className={currentStep === 'sign' ? 'font-semibold' : ''}>Sign & Send</span>
            <span className={currentStep === 'complete' ? 'font-semibold' : ''}>Complete</span>
          </div>
          <Progress
            value={
              currentStep === 'upload' ? 0 :
              currentStep === 'form' ? 20 :
              currentStep === 'prepare' ? 40 :
              currentStep === 'sign' ? 60 :
              currentStep === 'confirm' ? 80 :
              currentStep === 'complete' ? 100 : 0
            }
            className="w-full"
          />
        </div>

        {/* Upload Step */}
        {currentStep === 'upload' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Upload Token Assets
              </CardTitle>
              <CardDescription>
                Upload your token logo and optional banner image
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AssetUpload onUpload={handleAssetUpload} isUploading={isUploading} />
            </CardContent>
          </Card>
        )}

        {/* Form Step */}
        {currentStep === 'form' && (
          <Card>
            <CardHeader>
              <CardTitle>Token Details</CardTitle>
              <CardDescription>
                Fill in your token information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <LaunchForm formData={formData} setFormData={setFormData} />
              <Button
                onClick={handlePrepareLaunch}
                disabled={isPreparing}
                className="w-full"
              >
                {isPreparing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Preparing Launch...
                  </>
                ) : (
                  'Prepare Launch'
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Sign Step */}
        {currentStep === 'sign' && (
          <Card>
            <CardHeader>
              <CardTitle>Sign Transactions</CardTitle>
              <CardDescription>
                Review and sign {transactions?.length || 0} transactions to launch your token
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {mintAddress && (
                <Alert>
                  <AlertDescription>
                    <strong>Mint Address:</strong> {mintAddress}
                  </AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Transaction 1: Create Mint</span>
                  <Badge variant="outline">Ready</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Transaction 2: Create Metadata</span>
                  <Badge variant="outline">Ready</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Transaction 3: Create Pool</span>
                  <Badge variant="outline">Ready</Badge>
                </div>
              </div>
              <Button onClick={handleSignAndSend} className="w-full">
                Sign & Send Transactions
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Confirm Step */}
        {currentStep === 'confirm' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                Confirming Transactions
              </CardTitle>
              <CardDescription>
                Waiting for transactions to be confirmed on-chain
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Progress value={launchProgress.current} className="w-full mb-4" />
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {Math.round(launchProgress.current)}% complete
              </p>
            </CardContent>
          </Card>
        )}

        {/* Complete Step */}
        {currentStep === 'complete' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-600">
                <CheckCircle className="w-5 h-5" />
                Launch Complete!
              </CardTitle>
              <CardDescription>
                Your token has been successfully launched
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertDescription>
                  <strong>Token Address:</strong> {mintAddress}
                  <br />
                  <strong>Launch ID:</strong> {launchId}
                </AlertDescription>
              </Alert>
              <div className="flex gap-2">
                <Button onClick={handleReset} variant="outline" className="flex-1">
                  Launch Another Token
                </Button>
                <Button className="flex-1">
                  View on Solscan
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

// Asset Upload Component
function AssetUpload({
  onUpload,
  isUploading
}: {
  onUpload: (files: { logo?: File; banner?: File }) => void
  isUploading: boolean
}) {
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [bannerFile, setBannerFile] = useState<File | null>(null)

  const handleSubmit = () => {
    if (!logoFile) return
    onUpload({ logo: logoFile, banner: bannerFile || undefined })
  }

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="logo">Logo (Required) *</Label>
        <Input
          id="logo"
          type="file"
          accept="image/*"
          onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
          className="mt-1"
        />
        <p className="text-xs text-gray-500 mt-1">
          PNG/JPG/WebP, max 10MB. Will be resized to 512x512px.
        </p>
      </div>

      <div>
        <Label htmlFor="banner">Banner (Optional)</Label>
        <Input
          id="banner"
          type="file"
          accept="image/*"
          onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
          className="mt-1"
        />
        <p className="text-xs text-gray-500 mt-1">
          PNG/JPG/WebP, max 10MB. Will be resized to 1600x400px.
        </p>
      </div>

      <Button
        onClick={handleSubmit}
        disabled={!logoFile || isUploading}
        className="w-full"
      >
        {isUploading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Uploading...
          </>
        ) : (
          'Upload Assets'
        )}
      </Button>
    </div>
  )
}

// Launch Form Component
function LaunchForm({
  formData,
  setFormData
}: {
  formData: any
  setFormData: (data: any) => void
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="tokenName">Token Name *</Label>
          <Input
            id="tokenName"
            value={formData.tokenName || ''}
            onChange={(e) => setFormData({ ...formData, tokenName: e.target.value })}
            placeholder="My Token"
            maxLength={32}
          />
        </div>
        <div>
          <Label htmlFor="tokenSymbol">Symbol *</Label>
          <Input
            id="tokenSymbol"
            value={formData.tokenSymbol || ''}
            onChange={(e) => setFormData({ ...formData, tokenSymbol: e.target.value })}
            placeholder="MTK"
            maxLength={10}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="tokenDescription">Description *</Label>
        <Textarea
          id="tokenDescription"
          value={formData.tokenDescription || ''}
          onChange={(e) => setFormData({ ...formData, tokenDescription: e.target.value })}
          placeholder="Describe your token..."
          maxLength={1000}
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="initialSupply">Initial Supply *</Label>
          <Input
            id="initialSupply"
            type="number"
            value={formData.initialSupply || ''}
            onChange={(e) => setFormData({ ...formData, initialSupply: parseInt(e.target.value) || 0 })}
            placeholder="1000000"
            min={1}
            max={1000000000}
          />
        </div>
        <div>
          <Label htmlFor="decimals">Decimals</Label>
          <Input
            id="decimals"
            type="number"
            value={formData.decimals || 9}
            onChange={(e) => setFormData({ ...formData, decimals: parseInt(e.target.value) || 9 })}
            min={0}
            max={9}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="name">Project Name *</Label>
        <Input
          id="name"
          value={formData.name || ''}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="My Project"
          maxLength={100}
        />
      </div>

      <div>
        <Label htmlFor="description">Project Description</Label>
        <Textarea
          id="description"
          value={formData.description || ''}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Tell us about your project..."
          rows={2}
        />
      </div>
    </div>
  )
}