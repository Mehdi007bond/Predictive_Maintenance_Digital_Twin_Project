import React from 'react';
import { FailureLogEntry } from '../types';

interface FailureLogProps {
  log: FailureLogEntry[];
}

const FailureLog: React.FC<FailureLogProps> = ({ log }) => {
  if (log.length === 0) {
    return (
      <div className="text-gray-400 text-sm h-full flex items-center justify-center">
        <p>No failures recorded. System is operating normally.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 text-sm text-gray-300 max-h-[200px] overflow-y-auto pr-2">
        <div className="grid grid-cols-12 gap-2 font-semibold text-cyan-300 text-xs uppercase pb-2 border-b border-gray-700">
            <div className="col-span-3">Time</div>
            <div className="col-span-2">ID</div>
            <div className="col-span-7">Cause</div>
        </div>
        {log.map((entry) => (
        <div key={entry.id} className="p-2 rounded-md bg-red-900/30 hover:bg-red-900/50 border border-red-800/50 text-xs">
            <div className="grid grid-cols-12 gap-2">
                <div className="col-span-3 font-mono font-semibold">{entry.timestamp}</div>
                <div className="col-span-2 font-bold">ID: {entry.machineId}</div>
                <div className="col-span-7 text-red-200 font-semibold">{entry.details}</div>
            </div>
            <div className="mt-2 text-red-300/90 font-mono grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-1 border-t border-red-800/50 pt-1">
                <span>Vib: {entry.failureData.vibration.toFixed(3)}</span>
                <span>Temp: {entry.failureData.temperature.toFixed(1)}°C</span>
                <span>Curr: {entry.failureData.current.toFixed(2)}A</span>
                <span>Torque: {entry.failureData.torque.toFixed(1)}Nm</span>
            </div>
        </div>
      ))}
    </div>
  );
};

export default FailureLog;