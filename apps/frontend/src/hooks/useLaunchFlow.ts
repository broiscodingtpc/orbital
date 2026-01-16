import { useState, useRef, useCallback } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { VersionedTransaction } from '@solana/web3.js'
import { Connection } from '@solana/web3.js'
import axios from 'axios'

interface LaunchFormData {
  // Project fields
  name?: string
  description?: string

  // Token fields
  tokenName?: string
  tokenSymbol?: string
  tokenDescription?: string
  decimals?: number
  initialSupply?: number

  // Asset references
  logoIpfs?: string
  logoGatewayUrl?: string
  bannerIpfs?: string
  bannerGatewayUrl?: string

  // User wallet
  walletAddress?: string
}

interface LaunchState {
  formData: LaunchFormData
  uploadProgress: number
  launchProgress: { current: number }
  launchId: string | null
  mintAddress: string | null
  transactions: VersionedTransaction[] | null
  isUploading: boolean
  isPreparing: boolean
  isConfirming: boolean
  error: string | null
}

const initialState: LaunchState = {
  formData: {},
  uploadProgress: 0,
  launchProgress: { current: 0 },
  launchId: null,
  mintAddress: null,
  transactions: null,
  isUploading: false,
  isPreparing: false,
  isConfirming: false,
  error: null,
}

export function useLaunchFlow() {
  const { publicKey } = useWallet()
  const [state, setState] = useState<LaunchState>(initialState)

  const updateState = useCallback((updates: Partial<LaunchState>) => {
    setState(prev => ({ ...prev, ...updates }))
  }, [])

  const setFormData = useCallback((formData: LaunchFormData) => {
    updateState({ formData })
  }, [updateState])

  const uploadAssets = useCallback(async (logoFile: File, bannerFile?: File) => {
    updateState({ isUploading: true, error: null })

    try {
      const formData = new FormData()
      formData.append('logo', logoFile)
      if (bannerFile) {
        formData.append('banner', bannerFile)
      }

      const response = await axios.post('/api/uploads/token-assets', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const progress = progressEvent.total
            ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
            : 0
          updateState({ uploadProgress: progress })
        },
      })

      const assetData = response.data
      updateState({
        formData: {
          ...state.formData,
          logoIpfs: assetData.logoIpfs,
          logoGatewayUrl: assetData.logoGatewayUrl,
          bannerIpfs: assetData.bannerIpfs,
          bannerGatewayUrl: assetData.bannerGatewayUrl,
        },
        isUploading: false,
      })

      return assetData
    } catch (error: any) {
      updateState({
        isUploading: false,
        error: error.response?.data?.error || error.message,
      })
      throw error
    }
  }, [state.formData, updateState])

  const prepareLaunch = useCallback(async () => {
    if (!publicKey) throw new Error('Wallet not connected')
    if (!state.formData.logoGatewayUrl) throw new Error('Assets not uploaded')

    updateState({ isPreparing: true, error: null, launchProgress: { current: 0 } })

    try {
      const launchData = {
        ...state.formData,
        walletAddress: publicKey.toBase58(),
        links: [], // TODO: Add links support
      }

      const response = await axios.post('/api/launch/prepare', launchData)

      const { launchId, mintAddress, transactionsBase64 } = response.data

      // Decode transactions
      const transactions = transactionsBase64.map((txBase64: string) => {
        const txBuffer = Buffer.from(txBase64, 'base64')
        return VersionedTransaction.deserialize(txBuffer)
      })

      updateState({
        launchId,
        mintAddress,
        transactions,
        isPreparing: false,
      })

      return response.data
    } catch (error: any) {
      updateState({
        isPreparing: false,
        error: error.response?.data?.error || error.message,
      })
      throw error
    }
  }, [publicKey, state.formData, updateState])

  const confirmLaunch = useCallback(async (signatures: string[]) => {
    if (!state.launchId) throw new Error('No launch in progress')

    updateState({ isConfirming: true, error: null })

    try {
      const response = await axios.post('/api/launch/confirm', {
        launchId: state.launchId,
        signatures,
      })

      updateState({
        isConfirming: false,
        launchProgress: { current: 100 },
      })

      return response.data
    } catch (error: any) {
      updateState({
        isConfirming: false,
        error: error.response?.data?.error || error.message,
      })
      throw error
    }
  }, [state.launchId, updateState])

  const reset = useCallback(() => {
    setState(initialState)
  }, [])

  return {
    ...state,
    setFormData,
    uploadAssets,
    prepareLaunch,
    confirmLaunch,
    reset,
  }
}