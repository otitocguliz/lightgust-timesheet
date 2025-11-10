'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useWalletContext } from '@/lib/wallet/WalletProvider';

export default function Header() {
  const { isConnected, address, connect, disconnect, loading } = useWalletContext();
  const pathname = usePathname();

  const navigation = [
    { name: 'Home', href: '/', icon: '🏠' },
    { name: 'Projects', href: '/projects', icon: '📊' },
    { name: 'Timesheet', href: '/timesheet', icon: '⏰' },
    { name: 'Alerts', href: '/alerts', icon: '🚨' },
    { name: 'Authorizations', href: '/authorizations', icon: '🔐' },
  ];

  /**
   * Check if a navigation link is currently active
   * @param href The href path to check
   * @returns true if the path matches the current route
   */
  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 glass-effect border-b border-white/20 shadow-lg animate-fade-in">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg blur opacity-75 group-hover:opacity-100 transition duration-200"></div>
              <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
                <span className="text-2xl">⚡</span>
              </div>
            </div>
            <div>
              <h1 className="text-xl font-bold gradient-text">LightGust</h1>
              <p className="text-xs text-gray-500">Timesheet</p>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`
                  flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all duration-200
                  ${
                    isActive(item.href)
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md'
                      : 'text-gray-700 hover:bg-white/60 hover:text-blue-600'
                  }
                `}
              >
                <span>{item.icon}</span>
                <span className="text-sm">{item.name}</span>
              </Link>
            ))}
          </nav>

          {/* Wallet Connection */}
          <div className="flex items-center space-x-4">
            {isConnected && address ? (
              <div className="flex items-center space-x-3">
                <div className="hidden sm:flex items-center space-x-2 px-4 py-2 bg-white/60 rounded-lg border border-gray-200">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-mono text-gray-700">
                    {address.slice(0, 6)}...{address.slice(-4)}
                  </span>
                </div>
                <button
                  onClick={disconnect}
                  className="px-4 py-2 bg-white text-gray-700 rounded-lg border-2 border-gray-300 hover:border-red-500 hover:text-red-600 font-medium transition-all duration-200"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={connect}
                disabled={loading}
                className="relative px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg shadow-md hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none overflow-hidden group"
              >
                <span className="relative z-10 flex items-center space-x-2">
                  <span>🔗</span>
                  <span>{loading ? 'Connecting...' : 'Connect Wallet'}</span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden pb-4">
          <div className="flex items-center space-x-2 overflow-x-auto">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`
                  flex items-center space-x-1 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all duration-200
                  ${
                    isActive(item.href)
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md'
                      : 'bg-white/60 text-gray-700 hover:bg-white hover:text-blue-600'
                  }
                `}
              >
                <span className="text-sm">{item.icon}</span>
                <span className="text-xs">{item.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
