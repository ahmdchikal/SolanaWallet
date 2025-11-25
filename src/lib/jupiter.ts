import { PublicKey, Transaction, VersionedTransaction } from '@solana/web3.js'

const JUPITER_QUOTE_API = 'https://quote-api.jup.ag/v4/quote'
const JUPITER_SWAP_API = 'https://quote-api.jup.ag/v4/swap'

export type QuoteParams = {
  inputMint: string
  outputMint: string
  amount: number // in base units (lamports for SOL)
  slippageBps?: number
  onlyDirectRoutes?: boolean
}

export type QuoteResponse = any

export async function getJupiterQuote(params: QuoteParams): Promise<QuoteResponse> {
  const url = new URL(JUPITER_QUOTE_API)
  url.searchParams.set('inputMint', params.inputMint)
  url.searchParams.set('outputMint', params.outputMint)
  url.searchParams.set('amount', params.amount.toString())
  if (params.slippageBps !== undefined) url.searchParams.set('slippageBps', params.slippageBps.toString())
  if (params.onlyDirectRoutes) url.searchParams.set('onlyDirectRoutes', 'true')

  const res = await fetch(url.toString())
  if (!res.ok) throw new Error(`Jupiter quote failed: ${res.status} ${res.statusText}`)
  return res.json()
}

export type SwapRequest = {
  route: any
  userPublicKey: string
  wrapUnwrapSOL?: boolean
  asLegacyTransaction?: boolean
}

export async function getJupiterSwapTransaction(body: SwapRequest): Promise<any> {
  const res = await fetch(JUPITER_SWAP_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`Jupiter swap failed: ${res.status} ${res.statusText} - ${txt}`)
  }
  return res.json()
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64')
  }
  const binary = atob(b64)
  const len = binary.length
  const arr = new Uint8Array(len)
  for (let i = 0; i < len; i++) arr[i] = binary.charCodeAt(i)
  return arr
}

// Returns either a VersionedTransaction or a legacy Transaction depending on encoded data
export function txFromBase64(b64: string): Transaction | VersionedTransaction {
  const bytes = base64ToBytes(b64)
  // Try VersionedTransaction first
  try {
    // VersionedTransaction has a static `deserialize` method
    // @ts-ignore
    if (typeof VersionedTransaction?.deserialize === 'function') {
      try {
        // @ts-ignore
        return VersionedTransaction.deserialize(Buffer.from(bytes))
      } catch (e) {
        // fallthrough to legacy Transaction
      }
    }
  } catch (e) {
    // ignore
  }

  // Legacy
  return Transaction.from(bytes)
}

export function bytesFromBase64(b64: string): Uint8Array {
  return base64ToBytes(b64)
}
