'use client'

import React, { useState } from 'react'
import { useEffect } from 'react'
import { useWallet, useConnection } from '@solana/wallet-adapter-react'
import { LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js'
import { getJupiterQuote, getJupiterSwapTransaction, txFromBase64 } from '@/lib/jupiter'
import { toast } from 'sonner'
import { ExplorerLink } from '@/components/cluster/cluster-ui'
import { useTransactionToast } from '@/components/use-transaction-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

// Common mints
const WRAPPED_SOL_MINT = 'So11111111111111111111111111111111111111112'
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qY6kK2m2h5W3bV1mVq2c6g2g' // update if needed

export function SwapPanel() {
  const { publicKey, wallet, sendTransaction } = useWallet()
  const { connection } = useConnection()

  const [amountSol, setAmountSol] = useState('0.1')
  const [slippage, setSlippage] = useState(50) // bps = 0.5%
  const [routes, setRoutes] = useState<any[] | null>(null)
  const [selectedIndex, setSelectedIndex] = useState<number>(0)
  const [quote, setQuote] = useState<any | null>(null) // selected route
  const [midPriceUsd, setMidPriceUsd] = useState<number | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onGetQuote() {
    if (!publicKey) {
      toast.error('Connect wallet first')
      return
    }
    setLoading(true)
    try {
      const lamports = Math.round(parseFloat(amountSol || '0') * LAMPORTS_PER_SOL)
      const res = await getJupiterQuote({
        inputMint: WRAPPED_SOL_MINT,
        outputMint: USDC_MINT,
        amount: lamports,
        slippageBps: slippage,
      })

      if (!res || !res.data || res.data.length === 0) {
        toast.error('No route found')
        setQuote(null)
        return
      }

      // pick best route (first)
      const best = res.data[0]
      setQuote(best)
    } catch (err: any) {
      console.error(err)
      toast.error(`Quote failed: ${err?.message ?? err}`)
    } finally {
      setLoading(false)
    }
  }

  async function onSwap() {
    if (!publicKey) {
      toast.error('Connect wallet first')
      return
    }
    if (!quote) {
      toast.error('Get a quote first')
      return
    }

    // Basic price validation: priceImpactPct and amountOut vs slippage
    const priceImpact = parseFloat(quote.priceImpactPct ?? '0')
    if (priceImpact > 1) {
      toast.error(`Price impact too high (${priceImpact.toFixed(2)}%). Aborting.`)
      return
    }

    const expectedOut = Number(quote.outAmount) // in base units of USDC (usually 6 decimals)
    const minOut = expectedOut * (1 - slippage / 10000)

    setLoading(true)
    try {
      const swapReq = {
        route: quote,
        userPublicKey: publicKey.toString(),
        wrapUnwrapSOL: true,
        asLegacyTransaction: false,
      }
      const swapRes = await getJupiterSwapTransaction(swapReq)
      if (!swapRes) throw new Error('No swap response from Jupiter')

      // Gather all possible txs Jupiter may return
      const txB64s: string[] = []
      if (swapRes.setupTransactions && Array.isArray(swapRes.setupTransactions))
        txB64s.push(...swapRes.setupTransactions)
      if (swapRes.setupTransaction && typeof swapRes.setupTransaction === 'string')
        txB64s.push(swapRes.setupTransaction)
      if (swapRes.swapTransactions && Array.isArray(swapRes.swapTransactions)) txB64s.push(...swapRes.swapTransactions)
      if (swapRes.swapTransaction && typeof swapRes.swapTransaction === 'string') txB64s.push(swapRes.swapTransaction)
      if (swapRes.cleanupTransactions && Array.isArray(swapRes.cleanupTransactions))
        txB64s.push(...swapRes.cleanupTransactions)
      if (swapRes.cleanupTransaction && typeof swapRes.cleanupTransaction === 'string')
        txB64s.push(swapRes.cleanupTransaction)

      if (txB64s.length === 0) throw new Error('No transactions returned from Jupiter')

      // Decode to tx objects (VersionedTransaction or Transaction)
      const txObjs = txB64s.map((b64: string) => txFromBase64(b64))

      const anyWallet: any = wallet
      const signedTxs: any[] = []

      // If wallet supports signing multiple txs in one call
      if (anyWallet && typeof anyWallet.signAllTransactions === 'function' && txObjs.length > 1) {
        const signed = await anyWallet.signAllTransactions(txObjs)
        signedTxs.push(...signed)
      } else if (anyWallet && typeof anyWallet.signTransaction === 'function') {
        for (const txObj of txObjs) {
          const signed = await anyWallet.signTransaction(txObj)
          signedTxs.push(signed)
        }
      } else if (typeof sendTransaction === 'function') {
        // Fallback: use sendTransaction which signs+sends per tx
        let lastSig: string | null = null
        for (const txObj of txObjs) {
          const sig = await sendTransaction(txObj, connection)
          lastSig = sig
        }
        if (!lastSig) throw new Error('Failed to send transactions via sendTransaction')
        const pendingId = toast.loading('Swap submitted — awaiting confirmation')
        await connection.confirmTransaction(lastSig, 'confirmed')
        toast.dismiss(pendingId)
        toast.success('Swap confirmed', {
          description: <ExplorerLink path={`tx/${lastSig}`} label="View Transaction" />,
        })
        return
      } else {
        throw new Error('Wallet does not support signing transactions')
      }

      // Send signed transactions in order and capture signatures
      const sigs: string[] = []
      for (const signed of signedTxs) {
        const raw = signed.serialize()
        const sendSig = await connection.sendRawTransaction(raw)
        sigs.push(sendSig)
      }

      // Determine which signature corresponds to the main swap tx
      let mainIndex = txB64s.findIndex((b) => b === swapRes.swapTransaction)
      if (mainIndex === -1) mainIndex = sigs.length - 1
      const mainSig = sigs[mainIndex]

      const pendingId = toast.loading('Swap submitted — awaiting confirmation')
      await connection.confirmTransaction(mainSig, 'confirmed')
      toast.dismiss(pendingId)
      toast.success('Swap confirmed', {
        description: <ExplorerLink path={`tx/${mainSig}`} label="View Transaction" />,
      })
      if (swapRes.swapSignatures) console.debug('Jupiter swap signatures:', swapRes.swapSignatures)
    } catch (err: any) {
      console.error(err)
      toast.error(`Swap failed: ${err?.message ?? err}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardContent>
        <h3 className="text-lg font-semibold">Swap SOL → USDC (Jupiter)</h3>
        <div className="mt-3 grid gap-2">
          <label className="text-sm">Amount (SOL)</label>
          <Input value={amountSol} onChange={(e) => setAmountSol(e.target.value)} />

          <label className="text-sm">Slippage tolerance</label>
          <select className="p-2 rounded-md" value={slippage} onChange={(e) => setSlippage(Number(e.target.value))}>
            <option value={10}>0.1%</option>
            <option value={50}>0.5%</option>
            <option value={100}>1%</option>
          </select>

          <div className="flex gap-2 mt-2">
            <Button onClick={onGetQuote} disabled={loading}>
              Get Quote
            </Button>
            <Button onClick={onSwap} disabled={loading || !quote}>
              Swap
            </Button>
          </div>

          {quote && (
            <div className="mt-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-md">
              <div>
                Estimated out: {(Number(quote.outAmount) / Math.pow(10, quote.outDecimals ?? 6)).toFixed(6)} USDC
              </div>
              <div>Market price impact: {parseFloat(quote.priceImpactPct ?? '0').toFixed(4)}%</div>
              <div className="text-xs text-neutral-500">
                Route hops: {quote.steps?.length ?? quote.swapRoute?.legs?.length ?? 'N/A'}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
