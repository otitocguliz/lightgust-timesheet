'use client';

import { useWalletContext } from '@/lib/wallet/WalletProvider';
import { useAlerts } from '@/hooks/useAlerts';

export default function AlertsPage() {
  const { isConnected } = useWalletContext();
  const { alerts, loading, error } = useAlerts();

  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  const warningCount = alerts.filter(a => a.severity === 'warning').length;
  const infoCount = alerts.filter(a => a.severity === 'info').length;

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return '🚨';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      default: return '📌';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'border-red-200 bg-red-50';
      case 'warning': return 'border-yellow-200 bg-yellow-50';
      case 'info': return 'border-blue-200 bg-blue-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  const getSeverityTextColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-800';
      case 'warning': return 'text-yellow-800';
      case 'info': return 'text-blue-800';
      default: return 'text-gray-800';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">🚨 Budget Alerts & Notifications</h1>

      {!isConnected && (
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
          <p className="text-yellow-800">
            ⚠️ Please connect your wallet to view alerts.
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-lg mb-6">
          <p className="text-red-800">❌ {error}</p>
        </div>
      )}

      <div className="mb-6 flex gap-4">
        <div className="flex-1 bg-white border border-gray-200 p-4 rounded-lg">
          <span className="font-bold text-red-600">🚨 Critical:</span> {criticalCount}
        </div>
        <div className="flex-1 bg-white border border-gray-200 p-4 rounded-lg">
          <span className="font-bold text-yellow-600">⚠️ Warning:</span> {warningCount}
        </div>
        <div className="flex-1 bg-white border border-gray-200 p-4 rounded-lg">
          <span className="font-bold text-blue-600">ℹ️ Info:</span> {infoCount}
        </div>
      </div>

      {loading && (
        <div className="text-center py-8">
          <p className="text-gray-500">⏳ Loading alerts...</p>
        </div>
      )}

      {!loading && alerts.length === 0 && isConnected && (
        <div className="bg-white border border-gray-200 p-4 rounded-lg">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🔔</span>
            <div className="flex-1">
              <h3 className="font-bold mb-2">No Active Alerts</h3>
              <p className="text-gray-600 text-sm">
                Your projects are within budget. Alerts will appear here when a project approaches or exceeds its budget threshold.
              </p>
            </div>
          </div>
        </div>
      )}

      {!loading && alerts.length > 0 && (
        <div className="space-y-4">
          {alerts.map((alert, index) => (
            <div
              key={`${alert.projectId}-${index}`}
              className={`border p-4 rounded-lg ${getSeverityColor(alert.severity)}`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">{getSeverityIcon(alert.severity)}</span>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className={`font-bold ${getSeverityTextColor(alert.severity)}`}>
                      {alert.severity.toUpperCase()}: Budget Threshold Exceeded
                    </h3>
                    <span className="text-xs text-gray-500">
                      {new Date(alert.timestamp * 1000).toLocaleString()}
                    </span>
                  </div>
                  <p className={`text-sm ${getSeverityTextColor(alert.severity)} mb-2`}>
                    {alert.message}
                  </p>
                  <div className="text-xs text-gray-600 space-y-1">
                    <p>Project: {alert.projectName}</p>
                    <p>Threshold: {alert.threshold}%</p>
                    <p>Project ID: {alert.projectId.slice(0, 20)}...</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 bg-blue-50 border border-blue-200 p-4 rounded-lg">
        <h3 className="font-bold text-blue-800 mb-2">How Budget Monitoring Works</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Alerts are triggered when project costs exceed threshold percentages</li>
          <li>• Thresholds can be set per project (default: 90%)</li>
          <li>• All cost data remains encrypted until authorized decryption</li>
          <li>• Real-time monitoring via smart contract events</li>
        </ul>
      </div>
    </div>
  );
}
