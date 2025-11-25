'use client';

import { useState } from 'react';
import { useWalletContext } from '@/lib/wallet/WalletProvider';
import { useTimeEntry } from '@/hooks/useTimeEntry';
import { useFHEVMContext } from '@/lib/fhevm/FHEVMProvider';
import { useProjects } from '@/hooks/useProjects';

export default function TimesheetPage() {
  const { address, isConnected, chainId } = useWalletContext();
  const { isReady } = useFHEVMContext();
  const { submitTimeEntry, isSubmitting, error } = useTimeEntry();
  const { projects, loading: projectsLoading } = useProjects();
  
  const [projectId, setProjectId] = useState('');
  const [hours, setHours] = useState('');
  const [rate, setRate] = useState('');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isConnected) {
      setMessage('❌ Please connect wallet first');
      return;
    }

    if (!isReady) {
      setMessage('❌ FHEVM is not ready yet. Please wait...');
      return;
    }

    if (!projectId || !hours || !rate) {
      setMessage('❌ Please fill in all required fields');
      return;
    }

    try {
      const hoursNum = parseFloat(hours);
      const rateNum = parseFloat(rate);

      if (hoursNum <= 0 || hoursNum > 24) {
        setMessage('❌ Hours must be between 0 and 24');
        return;
      }

      if (rateNum <= 0) {
        setMessage('❌ Rate must be greater than 0');
        return;
      }

      setMessage('🔐 Encrypting data and submitting to blockchain...');

      const result = await submitTimeEntry({
        projectId,
        hours: hoursNum,
        rate: rateNum,
        description: description || '',
        date: new Date().toISOString().split('T')[0],
      });

      if (result) {
        setMessage('✅ Time entry successfully encrypted and saved on-chain!');
        setProjectId('');
        setHours('');
        setRate('');
        setDescription('');
        
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      console.error('Submit error:', err);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">📝 Log Your Time</h1>

      {!isConnected && (
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
          <p className="text-yellow-800">
            ⚠️ Please connect your wallet to log time entries.
          </p>
        </div>
      )}

      {isConnected && !isReady && (
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-6">
          <p className="text-blue-800">
            ⏳ Initializing FHEVM... Please wait.
          </p>
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-6">
        <p className="text-blue-800 text-sm">
          💡 Your hours and rate are encrypted using FHEVM before being stored on-chain. Only authorized parties can decrypt.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow">
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Project *</label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            disabled={!isConnected || isSubmitting || projectsLoading}
            className="w-full px-3 py-2 border border-gray-300 rounded"
          >
            <option value="">Select a project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          {projects.length === 0 && isConnected && !projectsLoading && (
            <p className="text-xs text-red-500 mt-1">
              No projects available. Please create a project first in the Projects page.
            </p>
          )}
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Date</label>
          <input
            type="date"
            defaultValue={new Date().toISOString().split('T')[0]}
            disabled
            className="w-full px-3 py-2 border border-gray-300 rounded bg-gray-50"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">
            Hours Worked *
          </label>
          <input
            type="number"
            min="0"
            max="24"
            step="0.5"
            placeholder="8"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            disabled={!isConnected || isSubmitting || !isReady}
            className="w-full px-3 py-2 border border-gray-300 rounded"
          />
          <p className="text-xs text-gray-500 mt-1">0 - 24 hours</p>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">
            Hourly Rate (USD) *
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="125.50"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            disabled={!isConnected || isSubmitting || !isReady}
            className="w-full px-3 py-2 border border-gray-300 rounded"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Description</label>
          <textarea
            maxLength={200}
            placeholder="Frontend development work..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={!isConnected || isSubmitting || !isReady}
            className="w-full px-3 py-2 border border-gray-300 rounded h-24"
          />
          <p className="text-xs text-gray-500 mt-1">
            {description.length}/200 characters
          </p>
        </div>

        {(message || error) && (
          <div className={`mb-4 p-3 rounded text-sm ${
            error ? 'bg-red-50 text-red-800' : 'bg-gray-50'
          }`}>
            {error || message}
          </div>
        )}

        <div className="flex gap-4">
          <button
            type="submit"
            disabled={!isConnected || isSubmitting || !isReady}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isSubmitting ? '⏳ Encrypting & Submitting...' : '🔐 Save & Encrypt'}
          </button>
          <button
            type="reset"
            disabled={isSubmitting}
            className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
            onClick={() => {
              setProjectId('');
              setHours('');
              setRate('');
              setDescription('');
              setMessage('');
            }}
          >
            Clear
          </button>
        </div>
      </form>

      <div className="mt-8 bg-gray-50 p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">How it works</h2>
        <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
          <li>Enter your hours worked and hourly rate</li>
          <li>Data is encrypted using FHEVM on your device</li>
          <li>Encrypted proof is generated and submitted to blockchain</li>
          <li>Smart contract aggregates encrypted costs without seeing values</li>
          <li>Only authorized parties can decrypt the aggregated data</li>
        </ol>
      </div>

      {chainId && (
        <div className="mt-6 text-xs text-gray-500">
          Connected: {address?.slice(0, 6)}...{address?.slice(-4)} • Chain ID: {chainId}
        </div>
      )}
    </div>
  );
}
