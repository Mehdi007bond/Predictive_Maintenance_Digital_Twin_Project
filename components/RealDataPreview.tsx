import React, { useState, useEffect } from 'react';
import { SensorDataPoint } from '../types';

interface RealDataPreviewProps {
  latestSensorData: SensorDataPoint | null;
  isRunning: boolean;
}

const RealDataPreview: React.FC<RealDataPreviewProps> = ({ latestSensorData, isRunning }) => {
  const [isNewData, setIsNewData] = useState(false);

  useEffect(() => {
    if (latestSensorData) {
      setIsNewData(true);
      const timer = setTimeout(() => setIsNewData(false), 200); // Highlight for 200ms
      return () => clearTimeout(timer);
    }
  }, [latestSensorData]);

  const renderData = () => {
    if (!isRunning || !latestSensorData) {
      return (
        <div className="text-gray-500 font-mono text-sm p-4">
          {isRunning ? '// Waiting for sensor data...' : '// System offline. Start simulation to see live data.'}
        </div>
      );
    }

    return (
      <pre className={`bg-gray-900/70 p-4 rounded-md text-sm text-gray-300 font-mono transition-colors duration-200 ${isNewData ? 'bg-cyan-500/10' : ''}`}>
        <code>
          {`{
  "timestamp": ${latestSensorData.time},
  "sensors": {
    "temperature": ${latestSensorData.temperature.toFixed(2)},
    "vibration": ${latestSensorData.vibration.toFixed(4)},
    "current": ${latestSensorData.current.toFixed(3)},
    "torque": ${latestSensorData.torque.toFixed(2)}
  },
  "system": {
    "total_working_hours": ${latestSensorData.total_working_hours.toFixed(1)}
  }
}`}
        </code>
      </pre>
    );
  };

  return (
    <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700">
      <h2 className="text-xl font-semibold mb-4 flex items-center gap-3">
         <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
        </svg>
        Live Sensor Feed
        {isRunning && <span className="text-xs font-mono uppercase tracking-widest text-green-400 animate-pulse bg-green-900/50 px-2 py-1 rounded-md">● REC</span>}
      </h2>
      {renderData()}
    </div>
  );
};

export default RealDataPreview;