'use client';

import { useState, useEffect, useCallback } from 'react';
import { useContract } from './useContract';
import { useWalletContext } from '@/lib/wallet/WalletProvider';

interface Alert {
  projectId: string;
  projectName: string;
  timestamp: number;
  threshold: number;
  severity: 'critical' | 'warning' | 'info';
  message: string;
}

export function useAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const contract = useContract();
  const { address } = useWalletContext();

  const loadAlerts = useCallback(async () => {
    if (!contract || !address) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Listen for BudgetThresholdExceeded events
      const filter = contract.filters.BudgetThresholdExceeded();
      const events = await contract.queryFilter(filter);
      
      const alertList: Alert[] = [];

      for (const event of events) {
        if (!('args' in event)) continue;
        const args = event.args;
        if (!args) continue;

        // Get project details
        const projectData = await contract.projects(args.projectId);
        
        // Only include alerts for projects managed by current user
        if (projectData.manager.toLowerCase() === address.toLowerCase()) {
          const block = await event.getBlock();
          const threshold = Number(args.threshold);
          // usagePercentage is the actual budget usage (0-100+)
          // If not provided (old events), default to threshold value
          const usagePercentage = args.usagePercentage !== undefined ? Number(args.usagePercentage) : threshold;
          
          // Determine severity based on actual usage percentage
          let severity: 'critical' | 'warning' | 'info' = 'info';
          if (usagePercentage >= 100) {
            severity = 'critical';  // Over budget
          } else if (usagePercentage >= 90) {
            severity = 'warning';   // Approaching budget
          } else if (usagePercentage >= 75) {
            severity = 'info';      // Getting close
          } else {
            // Skip alerts below 75% usage
            continue;
          }

          alertList.push({
            projectId: args.projectId,
            projectName: projectData.name,
            timestamp: block.timestamp,
            threshold,
            severity,
            message: usagePercentage >= 100
              ? `Project "${projectData.name}" has EXCEEDED budget (${usagePercentage.toFixed(1)}% used)`
              : `Project "${projectData.name}" has used ${usagePercentage.toFixed(1)}% of budget`,
          });
        }
      }

      // Sort by timestamp desc
      alertList.sort((a, b) => b.timestamp - a.timestamp);
      
      // Deduplicate: keep only the latest alert for each project
      const uniqueAlerts = new Map<string, Alert>();
      for (const alert of alertList) {
        const projectId = alert.projectId;
        // Only keep the first (latest) alert for each project
        if (!uniqueAlerts.has(projectId)) {
          uniqueAlerts.set(projectId, alert);
        }
      }
      
      // Convert map back to array and sort by timestamp desc
      const deduplicatedAlerts = Array.from(uniqueAlerts.values()).sort(
        (a, b) => b.timestamp - a.timestamp
      );
      
      console.log(`📊 Loaded ${deduplicatedAlerts.length} unique alerts (from ${alertList.length} total events)`);
      
      setAlerts(deduplicatedAlerts);
      setLoading(false);
    } catch (err: any) {
      console.error('Failed to load alerts:', err);
      setError(err.message || 'Failed to load alerts');
      setLoading(false);
    }
  }, [contract, address]);

  const setThreshold = async (projectId: string, thresholdPercent: number): Promise<boolean> => {
    if (!contract) {
      setError('Contract not available');
      return false;
    }

    try {
      console.log('Setting threshold for project:', projectId, 'to', thresholdPercent);
      const tx = await contract.setBudgetThreshold(projectId, thresholdPercent);
      await tx.wait();
      console.log('Threshold set successfully');
      return true;
    } catch (err: any) {
      console.error('Failed to set threshold:', err);
      setError(err.message || 'Failed to set threshold');
      return false;
    }
  };

  useEffect(() => {
    if (contract && address) {
      loadAlerts();
      
      // Set up event listener for real-time alerts
      const filter = contract.filters.BudgetThresholdExceeded();
      
      const handleEvent = (projectId: string, threshold: bigint) => {
        console.log('Budget threshold exceeded:', projectId, threshold.toString());
        loadAlerts(); // Reload all alerts
      };

      contract.on(filter, handleEvent);

      return () => {
        contract.off(filter, handleEvent);
      };
    }
  }, [contract, address, loadAlerts]);

  return {
    alerts,
    loading,
    error,
    loadAlerts,
    setThreshold,
  };
}

