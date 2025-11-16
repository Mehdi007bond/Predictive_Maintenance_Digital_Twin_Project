import React, { useState, useEffect } from 'react';
import { MachineType } from '../types';

export interface ProductionStats {
  [line: string]: {
    completed: number;
    inProgress: number;
    total: number;
  };
}

interface ProductionMetricsProps {
  isRunning: boolean;
  onProductCompleted?: (line: number) => void;
}

const ProductionMetrics: React.FC<ProductionMetricsProps> = ({ isRunning, onProductCompleted }) => {
  const [stats, setStats] = useState<ProductionStats>({
    1: { completed: 0, inProgress: 0, total: 0 },
    2: { completed: 0, inProgress: 0, total: 0 },
    3: { completed: 0, inProgress: 0, total: 0 },
    4: { completed: 0, inProgress: 0, total: 0 },
  });

  const [expandedLine, setExpandedLine] = useState<number | null>(null);
  const [totalProduction, setTotalProduction] = useState(0);
  const [totalPerformance, setTotalPerformance] = useState(0);

  // Reset stats when simulation stops
  useEffect(() => {
    if (!isRunning) {
      resetStats();
    }
  }, [isRunning]);

  // Update performance metrics
  useEffect(() => {
    const totalCompleted = Object.values(stats as Record<string, {completed: number; inProgress: number; total: number}>).reduce((sum, line: any) => sum + line.completed, 0);
    const totalItems = Object.values(stats as Record<string, {completed: number; inProgress: number; total: number}>).reduce((sum, line: any) => sum + line.total, 0);
    
    setTotalProduction(totalCompleted);
    
    if (totalItems > 0) {
      const performance = Math.round((totalCompleted / totalItems) * 100);
      setTotalPerformance(performance);
    } else {
      setTotalPerformance(0);
    }
  }, [stats]);

  // Public method to update stats (can be called from parent via ref)
  const updateProductionStats = (line: number, action: 'spawn' | 'complete') => {
    setStats(prev => {
      const lineKey = line.toString();
      const newStats = { ...prev };
      if (!newStats[lineKey]) {
        newStats[lineKey] = { completed: 0, inProgress: 0, total: 0 };
      }
      if (action === 'spawn') {
        newStats[lineKey].total += 1;
        newStats[lineKey].inProgress += 1;
      } else if (action === 'complete') {
        newStats[lineKey].completed += 1;
        if (newStats[lineKey].inProgress > 0) {
          newStats[lineKey].inProgress -= 1;
        }
        if (onProductCompleted) {
          onProductCompleted(line);
        }
      }
      return newStats;
    });
  };

  const resetStats = () => {
    setStats({
      1: { completed: 0, inProgress: 0, total: 0 },
      2: { completed: 0, inProgress: 0, total: 0 },
      3: { completed: 0, inProgress: 0, total: 0 },
      4: { completed: 0, inProgress: 0, total: 0 },
    });
    setExpandedLine(null);
  };

  // Expose updateProductionStats method
  useEffect(() => {
    (window as any).productionMetricsUpdate = updateProductionStats;
    (window as any).productionMetricsReset = resetStats;

    return () => {
      delete (window as any).productionMetricsUpdate;
      delete (window as any).productionMetricsReset;
    };
  }, [updateProductionStats, onProductCompleted]);

  const getLinePerformance = (line: string): number => {
    const lineData = stats[line];
    if (!lineData || lineData.total === 0) return 0;
    return Math.round((lineData.completed / lineData.total) * 100);
  };

  const getPerformanceColor = (performance: number): string => {
    if (performance >= 90) return 'text-green-400';
    if (performance >= 70) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getPerformanceBgColor = (performance: number): string => {
    if (performance >= 90) return 'bg-green-500/20 border-green-500/50';
    if (performance >= 70) return 'bg-yellow-500/20 border-yellow-500/50';
    return 'bg-red-500/20 border-red-500/50';
  };

  return (
    <div className="w-full space-y-4">
      {/* Overall Production Stats */}
      <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
        <h3 className="text-lg font-semibold mb-3 text-cyan-400">Production Overview</h3>
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-gray-700 p-3 rounded text-center">
            <div className="text-xs text-gray-400 mb-1">Total Produced</div>
            <div className="text-2xl font-bold text-cyan-400">{totalProduction}</div>
          </div>
          <div className="bg-gray-700 p-3 rounded text-center">
            <div className="text-xs text-gray-400 mb-1">Overall Performance</div>
            <div className={`text-2xl font-bold ${getPerformanceColor(totalPerformance)}`}>
              {totalPerformance}%
            </div>
          </div>
          <div className="bg-gray-700 p-3 rounded text-center">
            <div className="text-xs text-gray-400 mb-1">Active Lines</div>
            <div className="text-2xl font-bold text-blue-400">
              {Object.values(stats as Record<string, {completed: number; inProgress: number; total: number}>).filter(s => s.inProgress > 0).length}/4
            </div>
          </div>
        </div>

        {/* Expandable Lines Section */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-300 mb-2">Production by Line</h4>
          {Object.entries(stats).map(([lineNum, lineStats]: [string, any]) => {
            const performance = getLinePerformance(lineNum);
            const isExpanded = expandedLine === lineNum;

            return (
              <div
                key={lineNum}
                className={`rounded-lg border transition-all cursor-pointer ${
                  isExpanded
                    ? `${getPerformanceBgColor(performance)} p-3`
                    : 'bg-gray-700/50 border-gray-600 p-2 hover:bg-gray-700/70'
                }`}
                onClick={() => setExpandedLine(isExpanded ? null : lineNum)}
              >
                {/* Line Summary */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="font-semibold text-cyan-400">Line {lineNum}</div>
                    <div className={`text-sm font-bold ${getPerformanceColor(performance)}`}>
                      {performance}%
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <div className="text-gray-300">
                      <span className="text-green-400 font-semibold">{(lineStats as any).completed}</span>
                      <span className="text-gray-400"> / </span>
                      <span className="text-blue-400 font-semibold">{(lineStats as any).total}</span>
                    </div>
                    <svg
                      className={`w-4 h-4 text-gray-400 transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 14l-7 7m0 0l-7-7m7 7V3"
                      />
                    </svg>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-current/20 space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="text-center">
                        <div className="text-xs text-gray-400 mb-1">Completed</div>
                        <div className="text-lg font-bold text-green-400">
                          {(lineStats as any).completed}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-gray-400 mb-1">In Progress</div>
                        <div className="text-lg font-bold text-yellow-400">
                          {(lineStats as any).inProgress}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-gray-400 mb-1">Total</div>
                        <div className="text-lg font-bold text-blue-400">
                          {(lineStats as any).total}
                        </div>
                      </div>
                    </div>

                    {/* Performance Bar */}
                    <div className="mt-2">
                      <div className="text-xs text-gray-400 mb-1">Performance Bar</div>
                      <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            performance >= 90
                              ? 'bg-green-500'
                              : performance >= 70
                              ? 'bg-yellow-500'
                              : 'bg-red-500'
                          }`}
                          style={{ width: `${performance}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Reset Button */}
        {totalProduction > 0 && (
          <button
            onClick={resetStats}
            className="w-full mt-3 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-sm font-semibold rounded-lg transition-colors text-gray-300"
          >
            Reset Statistics
          </button>
        )}
      </div>

      {/* Performance Tips */}
      <div className="bg-gray-800 p-3 rounded-lg border border-gray-700 text-xs text-gray-400">
        <div className="font-semibold text-gray-300 mb-2">📊 Performance Tips</div>
        <ul className="space-y-1 list-disc list-inside">
          <li>Monitor each line's performance to identify bottlenecks</li>
          <li>Higher completion rates indicate better line efficiency</li>
          <li>Green = Excellent (≥90%), Yellow = Good (≥70%), Red = Needs attention</li>
        </ul>
      </div>
    </div>
  );
};

export default ProductionMetrics;
