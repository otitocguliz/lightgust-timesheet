'use client';

import { useState } from 'react';
import { useWalletContext } from '@/lib/wallet/WalletProvider';
import { useAuthorizations } from '@/hooks/useAuthorizations';

export default function AuthorizationsPage() {
  const { isConnected } = useWalletContext();
  const { 
    authorizations, 
    loading, 
    error, 
    grantAuthorization, 
    revokeAuthorization,
    availableProjects 
  } = useAuthorizations();

  const [recipientAddress, setRecipientAddress] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [granting, setGranting] = useState(false);
  const [message, setMessage] = useState('');

  const handleGrantAuthorization = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!recipientAddress || !selectedProjectId) {
      setMessage('❌ Please fill in all fields');
      return;
    }

    if (!recipientAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      setMessage('❌ Invalid Ethereum address');
      return;
    }

    setGranting(true);
    setMessage('Granting authorization...');

    const result = await grantAuthorization(selectedProjectId, recipientAddress);

    if (result) {
      setMessage('✅ Authorization granted successfully!');
      setRecipientAddress('');
      setSelectedProjectId('');
      setTimeout(() => setMessage(''), 3000);
    }

    setGranting(false);
  };

  const handleRevoke = async (projectId: string, address: string) => {
    if (!confirm('Are you sure you want to revoke this authorization?')) {
      return;
    }

    setMessage('Revoking authorization...');
    const result = await revokeAuthorization(projectId, address);

    if (result) {
      setMessage('✅ Authorization revoked successfully!');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">✅ Financial Authorizations</h1>

      {!isConnected && (
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
          <p className="text-yellow-800">
            ⚠️ Please connect your wallet to manage authorizations.
          </p>
        </div>
      )}

      {message && (
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-6">
          <p className="text-blue-800">{message}</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-lg mb-6">
          <p className="text-red-800">❌ {error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4">Grant Authorization</h2>
          
          <form onSubmit={handleGrantAuthorization} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Project *</label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                disabled={!isConnected || granting || availableProjects.length === 0}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              >
                <option value="">Select a project</option>
                {availableProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
              {availableProjects.length === 0 && isConnected && (
                <p className="text-xs text-gray-500 mt-1">
                  No projects available. Create a project first.
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Recipient Address *</label>
              <input
                type="text"
                value={recipientAddress}
                onChange={(e) => setRecipientAddress(e.target.value)}
                disabled={!isConnected || granting}
                placeholder="0x..."
                className="w-full px-3 py-2 border border-gray-300 rounded font-mono text-sm"
              />
              <p className="text-xs text-gray-500 mt-1">
                Ethereum address of the authorized party
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 p-3 rounded">
              <p className="text-xs text-blue-800">
                ℹ️ This grants read-only access to encrypted project cost data. The recipient can request decryption of aggregated costs.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={!isConnected || granting || !selectedProjectId || !recipientAddress}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {granting ? 'Granting...' : 'Grant Authorization'}
              </button>
              <button
                type="reset"
                onClick={() => {
                  setRecipientAddress('');
                  setSelectedProjectId('');
                  setMessage('');
                }}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
              >
                Clear
              </button>
            </div>
          </form>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4">Active Authorizations</h2>
          
          {loading && (
            <div className="text-center py-8">
              <p className="text-sm text-gray-500">⏳ Loading...</p>
            </div>
          )}

          {!loading && authorizations.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <p className="text-sm">No authorizations granted yet</p>
            </div>
          )}

          {!loading && authorizations.length > 0 && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {authorizations.map((auth, index) => (
                <div
                  key={`${auth.projectId}-${auth.authorizedAddress}-${index}`}
                  className="border border-gray-200 p-3 rounded"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{auth.projectName}</p>
                      <p className="text-xs text-gray-500 font-mono">
                        {auth.authorizedAddress.slice(0, 10)}...{auth.authorizedAddress.slice(-8)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRevoke(auth.projectId, auth.authorizedAddress)}
                      className="text-xs px-2 py-1 text-red-600 border border-red-300 rounded hover:bg-red-50"
                    >
                      Revoke
                    </button>
                  </div>
                  <p className="text-xs text-gray-400">
                    Granted: {new Date(auth.timestamp * 1000).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
        <h3 className="font-bold text-blue-800 mb-2">About Authorizations</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Authorizations grant read-only access to encrypted project data</li>
          <li>• Authorized parties can request decryption of aggregated costs</li>
          <li>• Individual time entries remain private</li>
          <li>• You can revoke authorizations at any time</li>
          <li>• All authorization events are recorded on-chain</li>
        </ul>
      </div>
    </div>
  );
}
