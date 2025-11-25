'use client'

import { ThemeProvider } from './theme-provider'
import { Toaster } from './ui/sonner'
import { AppHeader } from '@/components/app-header'
import React from 'react'
import { AppFooter } from '@/components/app-footer'
import { ClusterChecker } from '@/components/cluster/cluster-ui'
import { AccountChecker } from '@/components/account/account-ui'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FaHome, FaWallet, FaCogs } from 'react-icons/fa'

export function AppLayout({
  children,
  links,
}: {
  children: React.ReactNode
  links: { label: string; path: string }[]
}) {
  const pathname = usePathname()

  function isActive(path: string) {
    return path === '/' ? pathname === '/' : pathname.startsWith(path)
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <div className="min-h-screen flex bg-gradient-to-br from-neutral-50 dark:from-neutral-900 to-transparent">
        {/* Sidebar */}
        <aside className="hidden md:flex flex-col w-72 p-6 gap-6 bg-white/5 dark:bg-neutral-900/70 backdrop-blur-sm border-r border-black/5 dark:border-white/5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-md bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-bold text-white">
              SW
            </div>
            <div>
              <div className="font-semibold">Solanawallet</div>
              <div className="text-xs text-neutral-400 dark:text-neutral-300">Dashboard</div>
            </div>
          </div>

          <nav className="flex-1">
            <ul className="flex flex-col gap-2">
              <li>
                <Link
                  href="/"
                  className={`flex items-center gap-3 px-3 py-2 rounded-md ${isActive('/') ? 'bg-indigo-600/30 text-indigo-600 dark:text-white' : 'hover:bg-black/5 dark:hover:bg-white/5'}`}
                >
                  <FaHome /> <span className="text-sm">Home</span>
                </Link>
              </li>
              {links.map((l) => (
                <li key={l.path}>
                  <Link
                    href={l.path}
                    className={`flex items-center gap-3 px-3 py-2 rounded-md ${isActive(l.path) ? 'bg-indigo-600/30 text-indigo-600 dark:text-white' : 'hover:bg-black/5 dark:hover:bg-white/5'}`}
                  >
                    {/* choose icon by route */}
                    {l.path.includes('account') ? <FaWallet /> : <FaCogs />} <span className="text-sm">{l.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="text-xs text-neutral-500 dark:text-neutral-400">© {new Date().getFullYear()}</div>
        </aside>

        {/* Main column */}
        <div className="flex-1 flex flex-col">
          <header className="sticky top-0 z-40 bg-transparent backdrop-blur-sm border-b border-black/5 dark:border-white/5">
            <div className="container mx-auto p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <AppHeader links={links} />
              </div>
            </div>
          </header>

          <main className="flex-1 container mx-auto p-6">
            <ClusterChecker>
              <AccountChecker />
            </ClusterChecker>
            <div className="rounded-2xl p-1">
              <div className="bg-white dark:bg-neutral-900 rounded-2xl p-6 shadow-sm">{children}</div>
            </div>
          </main>

          <AppFooter />
        </div>
      </div>
      <Toaster />
    </ThemeProvider>
  )
}
