'use client';

import { useState } from 'react';
import { useWalletContext } from '@/lib/wallet/WalletProvider';
import { useProjects } from '@/hooks/useProjects';

export default function ProjectsPage() {
  const { isConnected } = useWalletContext();
  const { projects, loading, error, createProject, requestDecryption, checkBudgetThreshold } = useProjects();
  
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectBudget, setNewProjectBudget] = useState('');
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState('');

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newProjectName || !newProjectBudget) {
      setMessage('❌ Please fill in all fields');
      return;
    }

    const budgetNum = parseFloat(newProjectBudget);
    if (budgetNum <= 0) {
      setMessage('❌ Budget must be greater than 0');
      return;
    }

    setCreating(true);
    setMessage('Creating project...');

    const result = await createProject(newProjectName, budgetNum);
    
    if (result) {
      setMessage('✅ Project created successfully!');
      setNewProjectName('');
      setNewProjectBudget('');
      setShowCreateForm(false);
      setTimeout(() => setMessage(''), 3000);
    }
    
    setCreating(false);
  };

  const handleRequestDecryption = async (projectId: string) => {
    setMessage('Requesting decryption authorization...');
    const result = await requestDecryption(projectId);
    if (result) {
      setMessage('✅ Decryption authorized! You can now decrypt the data.');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleCheckBudget = async (projectId: string, projectName: string, decryptedCost?: string, budget?: string) => {
    if (!decryptedCost) {
      setMessage('⚠️ Please decrypt the cost first before checking budget.');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    const costNum = Number(decryptedCost) / 100;
    const budgetNum = Number(budget) / 100;
    const percentage = (costNum / budgetNum) * 100;

    setMessage(`🔍 Checking budget for "${projectName}"... (${percentage.toFixed(1)}% used)`);
    
    const result = await checkBudgetThreshold(projectId, percentage);
    if (result) {
      if (percentage >= 100) {
        setMessage(`🚨 CRITICAL! "${projectName}" has exceeded budget (${percentage.toFixed(1)}%). Check the Alerts page.`);
      } else if (percentage >= 90) {
        setMessage(`⚠️ WARNING! "${projectName}" has used ${percentage.toFixed(1)}% of budget. Check the Alerts page.`);
      } else {
        setMessage(`✅ Budget check complete. "${projectName}" is at ${percentage.toFixed(1)}% of budget.`);
      }
      setTimeout(() => setMessage(''), 5000);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">📊 Project Costs & Budget</h1>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          disabled={!isConnected}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
        >
          {showCreateForm ? 'Cancel' : '+ New Project'}
        </button>
      </div>

      {!isConnected && (
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
          <p className="text-yellow-800">
            ⚠️ Please connect your wallet to view and manage projects.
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

      {showCreateForm && (
        <form onSubmit={handleCreateProject} className="bg-white p-6 rounded-lg shadow mb-6">
          <h2 className="text-xl font-bold mb-4">Create New Project</h2>
          
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Project Name *</label>
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              disabled={creating}
              placeholder="Q4 Frontend Development"
              className="w-full px-3 py-2 border border-gray-300 rounded"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Budget (USD) *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={newProjectBudget}
              onChange={(e) => setNewProjectBudget(e.target.value)}
              disabled={creating}
              placeholder="50000.00"
              className="w-full px-3 py-2 border border-gray-300 rounded"
            />
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={creating}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
              {creating ? 'Creating...' : 'Create Project'}
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading && (
        <div className="text-center py-8">
          <p className="text-gray-500">⏳ Loading projects...</p>
        </div>
      )}

      {!loading && projects.length === 0 && isConnected && (
        <div className="bg-gray-50 p-8 rounded-lg text-center">
          <p className="text-gray-600 mb-4">No projects found</p>
          <p className="text-sm text-gray-500">Create your first project to get started</p>
        </div>
      )}

      {!loading && projects.length > 0 && (
        <div className="grid grid-cols-1 gap-6">
          {projects.map((project) => (
            <div key={project.id} className="bg-white p-6 rounded-lg shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-2xl font-bold">{project.name}</h2>
                  <p className="text-sm text-gray-500">
                    Created: {new Date(project.createdAt * 1000).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleRequestDecryption(project.id)}
                    className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    🔓 Decrypt
                  </button>
                  {project.decryptedCost && (
                    <button
                      onClick={() => handleCheckBudget(project.id, project.name, project.decryptedCost, project.budget)}
                      className="px-3 py-1 text-sm bg-orange-600 text-white rounded hover:bg-orange-700"
                    >
                      🔍 Check Budget
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 p-4 rounded">
                  <p className="text-sm text-gray-600 mb-1">Budget</p>
                  <p className="text-xl font-bold">
                    ${(Number(project.budget) / 100).toFixed(2)}
                  </p>
                </div>

                <div className="bg-gray-50 p-4 rounded">
                  <p className="text-sm text-gray-600 mb-1">Aggregated Cost</p>
                  {project.decryptedCost ? (
                    <>
                      <p className="text-xl font-bold text-green-600">
                        ${(Number(project.decryptedCost) / 100).toFixed(2)}
                      </p>
                      <p className="text-xs text-green-500 mt-1">✅ Decrypted</p>
                    </>
                  ) : (
                    <>
                      <p className="text-xl font-mono">🔒 ●●●●●</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Handle: {project.encryptedCost.slice(0, 10)}...
                      </p>
                    </>
                  )}
                </div>

                <div className="bg-gray-50 p-4 rounded">
                  <p className="text-sm text-gray-600 mb-1">Total Hours</p>
                  {project.decryptedHours ? (
                    <>
                      <p className="text-xl font-bold text-green-600">
                        {(Number(project.decryptedHours) / 100).toFixed(2)} hrs
                      </p>
                      <p className="text-xs text-green-500 mt-1">✅ Decrypted</p>
                    </>
                  ) : (
                    <>
                      <p className="text-xl font-mono">🔒 ●●●</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Handle: {project.encryptedHours.slice(0, 10)}...
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4 text-xs text-gray-500">
                <p>Project ID: {project.id.slice(0, 20)}...</p>
                <p>Manager: {project.manager.slice(0, 10)}...{project.manager.slice(-8)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 bg-blue-50 border border-blue-200 p-4 rounded-lg">
        <p className="text-blue-800 text-sm">
          💡 All cost and hours data are stored encrypted on-chain. Click "Request Decryption" to authorize yourself to decrypt the aggregated values.
        </p>
      </div>
    </div>
  );
}
