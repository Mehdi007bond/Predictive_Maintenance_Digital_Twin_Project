import React from 'react';
import { Machine, MaintenanceStatus } from '../types';
import { AllMachinesSnapshot } from '../hooks/useDataSimulation';

interface AllMachinesMonitorProps {
  machines: Machine[];
  snapshot: AllMachinesSnapshot;
}

const StatusCell: React.FC<{ status: MaintenanceStatus }> = ({ status }) => {
    const statusConfig = {
        [MaintenanceStatus.IDLE]: { color: 'bg-gray-500', text: 'Idle' },
        [MaintenanceStatus.HEALTHY]: { color: 'bg-green-500', text: 'Healthy' },
        [MaintenanceStatus.WARNING]: { color: 'bg-yellow-500', text: 'Warning' },
        [MaintenanceStatus.FAILURE_IMMINENT]: { color: 'bg-red-500', text: 'Failure' },
    };
    const config = statusConfig[status] || statusConfig[MaintenanceStatus.IDLE];
    return (
        <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${config.color}`}></span>
            <span>{config.text}</span>
        </div>
    );
};

const HealthScoreCell: React.FC<{ score: number | null }> = ({ score }) => {
    if (score === null) {
        return <span className="font-mono text-gray-500">-</span>;
    }
    
    let colorClass = 'text-gray-300';
    if (score >= 70) {
        colorClass = 'text-green-400';
    } else if (score >= 30) {
        colorClass = 'text-yellow-400';
    } else {
        colorClass = 'text-red-400';
    }

    return (
        <span className={`font-bold font-mono text-lg ${colorClass}`}>
            {score}
        </span>
    );
};


const AllMachinesMonitor: React.FC<AllMachinesMonitorProps> = ({ machines, snapshot }) => {
  return (
    <div className="bg-gray-800 p-4 rounded-b-xl max-h-[600px] overflow-y-auto">
        <h2 className="text-xl font-bold text-center text-cyan-400 mb-4">Factory Floor Live Status</h2>
        {Object.keys(snapshot).length === 0 ? (
            <p className="text-center text-gray-400 p-8">Start simulation to see live data for all machines.</p>
        ) : (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-300">
                <thead className="text-xs text-cyan-300 uppercase bg-gray-700/50 sticky top-0">
                    <tr>
                        <th scope="col" className="px-3 py-2">ID</th>
                        <th scope="col" className="px-3 py-2">Line</th>
                        <th scope="col" className="px-3 py-2">Type</th>
                        <th scope="col" className="px-3 py-2">Vibration</th>
                        <th scope="col" className="px-3 py-2">Health Score</th>
                        <th scope="col" className="px-3 py-2">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                    {machines.map((machine) => {
                        const data = snapshot[machine.id];
                        const latest = data?.latest;
                        const status = data?.status ?? MaintenanceStatus.IDLE;
                        const healthScore = data?.healthScore ?? null;
                        
                        return (
                            <tr key={machine.id} className="hover:bg-gray-700/50">
                                <td className="px-3 py-2 font-medium">{machine.id}</td>
                                <td className="px-3 py-2">{machine.line}</td>
                                <td className="px-3 py-2 text-gray-400">{machine.type}</td>
                                <td className="px-3 py-2 font-mono">{latest ? latest.vibration.toFixed(3) : '-'}</td>
                                <td className="px-3 py-2 text-center">
                                    <HealthScoreCell score={healthScore} />
                                </td>
                                <td className="px-3 py-2">
                                    <StatusCell status={status} />
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
        )}
    </div>
  );
};

export default AllMachinesMonitor;