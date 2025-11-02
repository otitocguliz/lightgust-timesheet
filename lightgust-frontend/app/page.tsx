'use client';

import Link from 'next/link';
import { useWalletContext } from '@/lib/wallet/WalletProvider';

export default function Home() {
  const { isConnected } = useWalletContext();

  const features = [
    {
      icon: '🔒',
      title: 'Encrypted Time Tracking',
      description: 'Log hours and rates with full encryption. Your data stays private on-chain.',
      gradient: 'from-blue-500 to-cyan-500',
    },
    {
      icon: '💰',
      title: 'Cost Aggregation',
      description: 'Automatic encrypted cost calculation without revealing individual entries.',
      gradient: 'from-purple-500 to-pink-500',
    },
    {
      icon: '🔓',
      title: 'Authorized Decryption',
      description: 'Project managers can decrypt aggregated totals with proper authorization.',
      gradient: 'from-green-500 to-emerald-500',
    },
    {
      icon: '🚨',
      title: 'Budget Monitoring',
      description: 'Real-time alerts when projects approach budget thresholds.',
      gradient: 'from-orange-500 to-red-500',
    },
  ];

  const steps = [
    { number: '01', title: 'Connect Wallet', description: 'Link your MetaMask to get started' },
    { number: '02', title: 'Create Project', description: 'Set up a project with budget' },
    { number: '03', title: 'Log Time', description: 'Record encrypted hours and rates' },
    { number: '04', title: 'Monitor & Decrypt', description: 'Track costs and decrypt when needed' },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 px-4">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 via-purple-600/10 to-pink-600/10"></div>
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(0,0,0,0.05) 1px, transparent 0)',
          backgroundSize: '32px 32px'
        }}></div>
        
        <div className="relative max-w-7xl mx-auto">
          <div className="text-center animate-slide-up">
            <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/60 backdrop-blur-sm rounded-full border border-purple-200 mb-6">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              <span className="text-sm font-semibold text-gray-700">Powered by FHEVM</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              <span className="gradient-text">Privacy-First</span>
              <br />
              <span className="text-gray-800">Time Tracking</span>
            </h1>
            
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Encrypted timesheet and cost estimation on Ethereum. 
              Keep your data confidential while enabling transparent project management.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {isConnected ? (
                <>
                  <Link
                    href="/projects"
                    className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-200"
                  >
                    View Projects →
                  </Link>
                  <Link
                    href="/timesheet"
                    className="px-8 py-4 bg-white text-gray-700 font-semibold rounded-xl border-2 border-gray-300 hover:border-blue-500 hover:text-blue-600 transition-all duration-200"
                  >
                    Log Time
                  </Link>
                </>
              ) : (
                <div className="px-8 py-4 bg-yellow-50 border-2 border-yellow-200 rounded-xl">
                  <p className="text-yellow-800 font-medium">
                    👆 Connect your wallet to get started
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              Why <span className="gradient-text">LightGust</span>?
            </h2>
            <p className="text-lg text-gray-600">
              Built on FHEVM for maximum privacy and security
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group bg-white rounded-2xl p-6 shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all duration-300 border border-gray-100 animate-slide-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className={`w-16 h-16 bg-gradient-to-br ${feature.gradient} rounded-2xl flex items-center justify-center text-3xl mb-4 transform group-hover:scale-110 transition-transform duration-200`}>
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 px-4 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              How It Works
            </h2>
            <p className="text-lg text-gray-600">
              Get started in 4 simple steps
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="relative">
                <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-200 border border-gray-100">
                  <div className="text-6xl font-bold text-gray-100 mb-4">
                    {step.number}
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-gray-600">
                    {step.description}
                  </p>
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 right-0 transform translate-x-1/2 -translate-y-1/2">
                    <div className="text-4xl text-gray-300">→</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl p-12 shadow-2xl">
            <div className="absolute inset-0 bg-black/10"></div>
            <div className="relative z-10 text-center text-white">
              <h2 className="text-4xl font-bold mb-4">
                Ready to Get Started?
              </h2>
              <p className="text-xl mb-8 opacity-90">
                Join the future of privacy-preserving time tracking
              </p>
              {isConnected ? (
                <Link
                  href="/projects"
                  className="inline-block px-8 py-4 bg-white text-blue-600 font-semibold rounded-xl shadow-lg hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-200"
                >
                  Create Your First Project
                </Link>
              ) : (
                <p className="text-lg opacity-90">
                  Connect your wallet above to begin
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-gray-200">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <span className="text-2xl">⚡</span>
            <span className="text-xl font-bold gradient-text">LightGust Timesheet</span>
          </div>
          <p className="text-gray-600 mb-4">
            Built with FHEVM on Ethereum Sepolia
          </p>
          <div className="flex items-center justify-center space-x-6 text-sm text-gray-500">
            <span>🔒 Fully Encrypted</span>
            <span>•</span>
            <span>⚡ Fast & Secure</span>
            <span>•</span>
            <span>🌐 Decentralized</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
