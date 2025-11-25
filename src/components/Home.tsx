// src/components/Home.tsx
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'

function WalletInfo() {
  // basic placeholder WalletInfo component to avoid missing-module error
  return (
    <div className="mt-4">
      <p className="text-sm text-gray-500">Wallet not connected.</p>
    </div>
  )
}

export default function Home() {
  return (
    <div className="p-6">
      <h1 className="text-2xl mb-4">Solana Web Wallet (Devnet)</h1>
      <WalletMultiButton />
      <WalletInfo />
    </div>
  )
}
