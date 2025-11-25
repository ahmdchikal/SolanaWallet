'use client'

import { AppHero } from '@/components/app-hero'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { FaWallet, FaBolt, FaLink } from 'react-icons/fa'
import { JSX } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { useGetBalance, useGetSignatures } from '@/components/account/account-data-access'
import { ellipsify } from '@/lib/utils'
import { LAMPORTS_PER_SOL } from '@solana/web3.js'
import { AccountButtons } from '@/components/account/account-ui'
import { SwapPanel } from '@/components/swap/swap-panel'

const links: { label: string; href: string; icon: JSX.Element }[] = [
  { label: 'Solana Docs', href: 'https://docs.solana.com/', icon: <FaLink className="mr-2 text-purple-400" /> },
  { label: 'Solana Faucet', href: 'https://faucet.solana.com/', icon: <FaBolt className="mr-2 text-blue-400" /> },
  {
    label: 'Solana Cookbook',
    href: 'https://solana.com/developers/cookbook/',
    icon: <FaLink className="mr-2 text-green-400" />,
  },
  {
    label: 'Solana Stack Overflow',
    href: 'https://solana.stackexchange.com/',
    icon: <FaLink className="mr-2 text-yellow-400" />,
  },
  {
    label: 'Solana Developers GitHub',
    href: 'https://github.com/solana-developers/',
    icon: <FaLink className="mr-2 text-pink-400" />,
  },
]

import { useTheme } from 'next-themes'

export function DashboardFeature() {
  const { theme } = useTheme()

  // Wallet from adapter and balance + signatures via data-access hooks
  const { publicKey } = useWallet()
  const balanceQuery = publicKey ? useGetBalance({ address: publicKey }) : null
  const sigsQuery = publicKey ? useGetSignatures({ address: publicKey }) : null

  return (
    <div className="relative w-full">
      <div className="container mx-auto max-w-7xl py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main column (left, spans 2 on md+) */}
          <div className="md:col-span-2 space-y-6">
            {/* Top balance card */}
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <Card
                className={`p-6 rounded-2xl shadow-md ${theme === 'dark' ? 'bg-gradient-to-br from-neutral-900/80 to-neutral-800/80' : 'bg-white'}`}
              >
                <CardContent className="flex items-center justify-between gap-6">
                  <div>
                    <div className={`text-xs ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      Total balance
                    </div>
                    <div className={`text-3xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                      {balanceQuery
                        ? balanceQuery.isLoading
                          ? '...'
                          : `${Math.round(((balanceQuery.data ?? 0) / LAMPORTS_PER_SOL) * 100000) / 100000} SOL`
                        : '--'}
                    </div>
                    <div className={`text-sm ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      Wallet: {publicKey ? ellipsify(publicKey.toString(), 8) : 'Not connected'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button className="px-4 py-2 rounded-lg bg-indigo-600 text-white">Buy</button>
                    {/* AccountButtons renders modal triggers for Send/Receive */}
                    {publicKey ? (
                      <AccountButtons address={publicKey} />
                    ) : (
                      <button className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700">
                        Connect Wallet
                      </button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Grid of small cards (portfolio, markets, quick links) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-neutral-900/60' : 'bg-white'}`}>
                <CardContent>
                  <div className="text-sm text-neutral-400">Portfolio</div>
                  <div className="font-semibold text-lg">Tokens & NFTs</div>
                </CardContent>
              </Card>

              <Card className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-neutral-900/60' : 'bg-white'}`}>
                <CardContent>
                  <div className="text-sm text-neutral-400">Quick Links</div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {links.map((link, idx) => (
                      <a
                        key={idx}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-indigo-600 dark:text-indigo-300 hover:underline"
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Right column: Recent activity */}
          <div className="md:col-span-1">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
              <Card className={`p-4 rounded-2xl ${theme === 'dark' ? 'bg-neutral-900/60' : 'bg-white'}`}>
                <CardContent>
                  <div className="flex items-center justify-between mb-3">
                    <div className="font-semibold">Recent Activity</div>
                    <div className="text-sm text-neutral-400">Latest</div>
                  </div>
                  {!publicKey && (
                    <div className={`text-sm ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      Connect your wallet to view activity.
                    </div>
                  )}
                  {sigsQuery?.isLoading && <div className="text-sm text-neutral-400">Loading...</div>}
                  {sigsQuery?.isError && <div className="text-sm text-red-500">Error loading activity</div>}
                  {sigsQuery?.data && (
                    <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {sigsQuery.data.slice(0, 8).map((item) => (
                        <li key={item.signature} className="py-3">
                          <div className="flex items-center justify-between">
                            <div className="text-sm font-mono text-indigo-600 dark:text-indigo-300">
                              {ellipsify(item.signature, 8)}
                            </div>
                            <div className={`text-sm ${item.err ? 'text-red-500' : 'text-green-500'}`}>
                              {item.err ? 'Failed' : 'Success'}
                            </div>
                          </div>
                          <div className="text-xs text-neutral-400">
                            Slot {item.slot} • {item.blockTime ? new Date(item.blockTime * 1000).toLocaleString() : '—'}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-4">
              <SwapPanel />
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
