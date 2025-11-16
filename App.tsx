// FIX: Replaced placeholder content with a complete and functional App component.
import React, { useState } from 'react';
import { useDataSimulation } from './hooks/useDataSimulation';
import ControlPanel from './components/ControlPanel';
import DigitalTwinChart from './components/DigitalTwinChart';
import FailureLog from './components/MaintenanceAdvisor';
import RealDataPreview from './components/RealDataPreview';
import FactoryFloor3D from './components/FactoryFloor3D';
import TechnicalOverview from './components/TechnicalOverview';
import DataProcessingOverview from './components/DataProcessingOverview';
import AllMachinesMonitor from './components/AllMachinesMonitor';
import ProductionMetrics from './components/ProductionMetrics';
import { Machine, MaintenanceStatus } from './types';

const StatusIndicator: React.FC<{ status: MaintenanceStatus }> = ({ status }) => {
  const statusConfig = {
    [MaintenanceStatus.IDLE]: { color: 'bg-gray-500', textColor: 'text-gray-500', text: 'Idle' },
    [MaintenanceStatus.HEALTHY]: { color: 'bg-green-500', textColor: 'text-green-500', text: 'Healthy' },
    [MaintenanceStatus.WARNING]: { color: 'bg-yellow-500', textColor: 'text-yellow-500', text: 'Warning' },
    [MaintenanceStatus.FAILURE_IMMINENT]: { color: 'bg-red-500', textColor: 'text-red-500', text: 'Failure Imminent' },
  };
  const config = statusConfig[status];

  return (
    <div className="p-4 bg-gray-800 rounded-xl border border-gray-700">
      <h3 className="text-lg font-semibold mb-2 text-gray-200">Selected Machine Status</h3>
      <div className="flex items-center gap-3">
        <span className={`h-4 w-4 rounded-full ${config.color} animate-pulse`}></span>
        <span className={`text-lg font-bold ${config.textColor}`}>{config.text}</span>
      </div>
    </div>
  );
};


const App: React.FC = () => {
  const {
    machines,
    selectedMachine,
    setSelectedMachineId,
    chartData,
    latestSensorData,
    allMachinesSnapshot,
    failureLog,
    status,
    isRunning,
    start,
    stop,
    reset,
  } = useDataSimulation();

  const [activeTab, setActiveTab] = useState<'monitor' | 'tech' | 'data'>('monitor');
  const [isHangarLit, setIsHangarLit] = useState(true);

  return (
    <div className="bg-gray-900 text-white min-h-screen font-sans p-4 lg:p-6">
      <div className="container mx-auto max-w-screen-2xl">
        <header className="mb-6">
          <h1 className="text-3xl lg:text-4xl font-bold text-cyan-400">Industrial IoT Digital Twin Dashboard</h1>
          <p className="text-gray-400 mt-1">Predictive Maintenance Simulation for Smart Factories</p>
        </header>
        
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left Sidebar */}
          <aside className="lg:col-span-3 space-y-6">
            <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700">
              <h2 className="text-xl font-semibold mb-4">Machine Selector</h2>
              <select
                value={selectedMachine.id}
                onChange={(e) => setSelectedMachineId(Number(e.target.value))}
                className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {machines.map((machine: Machine) => (
                  <option key={machine.id} value={machine.id}>
                    Line {machine.line} - {machine.type} (ID: {machine.id})
                  </option>
                ))}
              </select>
            </div>
            <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700">
                <h2 className="text-xl font-semibold mb-4">Simulation Controls</h2>
                <ControlPanel isRunning={isRunning} onStart={start} onStop={stop} onReset={reset} />
            </div>
            <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700">
                <h2 className="text-xl font-semibold mb-4">Display Controls</h2>
                <button
                    onClick={() => setIsHangarLit(prev => !prev)}
                    className="w-full px-4 py-3 bg-gray-600 text-white font-semibold rounded-lg shadow-md hover:bg-gray-700 transition-colors duration-300 flex items-center justify-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    Hangar Lights: {isHangarLit ? 'ON' : 'OFF'}
                </button>
            </div>
             <StatusIndicator status={status} />
            <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700 min-h-[300px]">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Failure Log
                </h2>
                <FailureLog log={failureLog} />
            </div>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-6 space-y-6">
             <div className="h-[40vh] lg:h-[450px] bg-gray-800 p-1 rounded-xl shadow-2xl border border-gray-700">
                <FactoryFloor3D 
                    machines={machines} 
                    snapshot={allMachinesSnapshot} 
                    isRunning={isRunning} 
                    onMachineSelect={setSelectedMachineId}
                    selectedMachineId={selectedMachine.id}
                    isHangarLit={isHangarLit}
                />
             </div>
             <div className="h-[40vh] lg:h-[450px] bg-gray-800 p-4 pt-8 rounded-xl shadow-2xl border border-gray-700">
                <h2 className="text-xl font-semibold mb-4 px-4 -mt-2">Vibration Analysis (Machine {selectedMachine.id})</h2>
                <DigitalTwinChart data={chartData} />
             </div>
             <div className="bg-gray-800 p-4 rounded-xl shadow-2xl border border-gray-700">
                <ProductionMetrics isRunning={isRunning} />
             </div>
          </div>

          {/* Right Sidebar */}
          <aside className="lg:col-span-3 space-y-6">
             <RealDataPreview latestSensorData={latestSensorData} isRunning={isRunning} />
             <div className="bg-gray-800 rounded-xl shadow-2xl border border-gray-700">
                <div className="flex border-b border-gray-700 text-sm">
                    <button onClick={() => setActiveTab('monitor')} className={`flex-1 p-3 font-semibold transition-colors ${activeTab === 'monitor' ? 'bg-gray-700 text-cyan-400' : 'text-gray-400 hover:bg-gray-700/50'}`}>
                        Factory Monitor
                    </button>
                    <button onClick={() => setActiveTab('tech')} className={`flex-1 p-3 font-semibold transition-colors ${activeTab === 'tech' ? 'bg-gray-700 text-cyan-400' : 'text-gray-400 hover:bg-gray-700/50'}`}>
                        Tech Overview
                    </button>
                    <button onClick={() => setActiveTab('data')} className={`flex-1 p-3 font-semibold transition-colors ${activeTab === 'data' ? 'bg-gray-700 text-cyan-400' : 'text-gray-400 hover:bg-gray-700/50'}`}>
                        Data Processing
                    </button>
                </div>
                <div className="p-1">
                    {activeTab === 'monitor' ? <AllMachinesMonitor machines={machines} snapshot={allMachinesSnapshot} /> :
                     activeTab === 'tech' ? <TechnicalOverview /> : 
                     <DataProcessingOverview />}
                </div>
             </div>
          </aside>
        </main>
      </div>
    </div>
  );
};

export default App;