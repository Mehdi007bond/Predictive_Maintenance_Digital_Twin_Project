import { useState, useEffect, useRef, useCallback } from 'react';
import { SensorDataPoint, MaintenanceStatus, ChartDataPoint, Machine, MachineType, FailureLogEntry } from '../types';

// --- SIMULATION CONFIGURATION ---
const NUM_LINES = 4;
const MACHINE_TYPES: MachineType[] = [MachineType.FRAISEUSE, MachineType.CONVOYEUR, MachineType.MACHINE_DE_FINITION];
const MACHINES_PER_LINE = MACHINE_TYPES.length;
const TOTAL_MACHINES = NUM_LINES * MACHINES_PER_LINE;

const MAX_DATA_POINTS_PER_MACHINE = 50;
const SIMULATION_INTERVAL = 1000; // ms
const PREDICTION_HORIZON = 10;
const FAILURE_STATE_DURATION = 80; // Ticks before failure where degradation occurs
const MACHINE_LIFESPAN_TICKS = 400; // A machine will fail at some point within this time

const VIBRATION_WARNING_THRESHOLD = 2.5;
const VIBRATION_FAILURE_THRESHOLD = 3.5;

// --- SENSOR PROFILES ---
const BASE_PROFILES = {
  [MachineType.FRAISEUSE]: { temp: 40, current: 5, torque: 50, vibration: 1.0, degradation: { temp: 0.2, current: 0.05, torque: 0.2, vibration: 0.05 } },
  [MachineType.CONVOYEUR]: { temp: 35, current: 3, torque: 30, vibration: 0.8, degradation: { temp: 0.15, current: 0.06, torque: 0.15, vibration: 0.06 } },
  [MachineType.MACHINE_DE_FINITION]: { temp: 45, current: 8, torque: 20, vibration: 1.2, degradation: { temp: 0.25, current: -0.04, torque: -0.1, vibration: 0.07 } },
};

// --- MACHINE INITIALIZATION ---
const initializeMachines = (): Machine[] => {
  const machines: Machine[] = [];
  let machineId = 1;
  for (let line = 1; line <= NUM_LINES; line++) {
    for (const type of MACHINE_TYPES) {
      machines.push({ id: machineId++, line, type });
    }
  }
  return machines;
};

interface MachineState {
  data: SensorDataPoint[];
  status: MaintenanceStatus;
  time: number;
  failureTick: number;
  baseProfile: typeof BASE_PROFILES[MachineType];
}

export interface AllMachinesSnapshot {
    [machineId: number]: {
        latest: SensorDataPoint | null;
        status: MaintenanceStatus;
        healthScore: number | null;
    };
}

// --- CUSTOM MODEL INTEGRATION ZONE ---
/**
 * This is the placeholder for your custom model prediction logic.
 * You can implement either an API call to a backend model or
 * use a client-side model with TensorFlow.js.
 * 
 * @param sensorDataSequence An array of the most recent SensorDataPoint objects.
 * @returns A promise that resolves to a MaintenanceStatus.
 */
const runCustomModelPrediction = async (sensorDataSequence: SensorDataPoint[]): Promise<MaintenanceStatus> => {
  // Ensure you have enough data for your model's input shape.
  // This example uses 50, but you should change it to match your model's sequence length.
  if (sensorDataSequence.length < 50) { 
    return MaintenanceStatus.HEALTHY; // Not enough data, assume healthy
  }
  
  // Select the most recent data points to match your model's input
  const modelInput = sensorDataSequence.slice(-50); 
  
  // --- OPTION A: API Call to a Hosted Keras/TensorFlow Model ---
  /*
  try {
    const response = await fetch('https://your-model-api.com/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Structure the data exactly as your API expects.
        // This example assumes your model takes an array of sequences,
        // and each item in the sequence has 4 features.
        instances: [modelInput.map(d => [d.vibration, d.temperature, d.current, d.torque])]
      })
    });
    if (!response.ok) {
        throw new Error(`API Error: ${response.statusText}`);
    }
    const prediction = await response.json();
    
    // Map the prediction output (e.g., 0, 1, 2) to your status enum
    const predictedClass = prediction.result[0]; // Adjust based on your API response structure
    if (predictedClass === 2) return MaintenanceStatus.FAILURE_IMMINENT;
    if (predictedClass === 1) return MaintenanceStatus.WARNING;
    return MaintenanceStatus.HEALTHY;

  } catch (error) {
    console.error("Error calling prediction API:", error);
    return MaintenanceStatus.HEALTHY; // Default to healthy on API error
  }
  */

  // --- OPTION B: Client-side Inference with TensorFlow.js ---
  /*
  // Prerequisite: Convert your Keras model to TF.js format and load it.
  // This would typically be done once when your app starts.
  // const model = await tf.loadLayersModel('path/to/your/model/model.json');

  // Assuming 'model' is available in this scope:
  try {
    // 1. Preprocess the data into a tensor. The shape must match your model's input.
    // This example assumes a shape of [1, 50, 4].
    const inputTensor = tf.tensor([modelInput.map(d => [d.vibration, d.temperature, d.current, d.torque])]);
    
    // 2. Make a prediction
    const prediction = model.predict(inputTensor);
    
    // 3. Process the output tensor to get the result
    const predictionData = await prediction.data();
    const predictedClass = predictionData.indexOf(Math.max(...predictionData)); // Example for classification output

    // 4. Clean up tensors to prevent memory leaks
    inputTensor.dispose();
    prediction.dispose();

    // 5. Map prediction to status
    if (predictedClass === 2) return MaintenanceStatus.FAILURE_IMMINENT;
    if (predictedClass === 1) return MaintenanceStatus.WARNING;
    return MaintenanceStatus.HEALTHY;

  } catch(error) {
     console.error("Error during TF.js prediction:", error);
     return MaintenanceStatus.HEALTHY; // Default to healthy on model error
  }
  */

  // --- Fallback if no model is implemented ---
  // This function is a placeholder. By default it returns HEALTHY.
  // You must implement one of the options above for it to work.
  return Promise.resolve(MaintenanceStatus.HEALTHY); 
};
// --- END OF CUSTOM MODEL INTEGRATION ZONE ---


const calculateHealthScore = (vibration: number): number => {
    const absVib = Math.abs(vibration);
    let score: number;

    if (absVib < VIBRATION_WARNING_THRESHOLD) { // 0 to 2.5
        // Scale from 100 down to 70
        score = 100 - (absVib / VIBRATION_WARNING_THRESHOLD) * 30;
    } else if (absVib < VIBRATION_FAILURE_THRESHOLD) { // 2.5 to 3.5
        // Scale from 70 down to 30
        const range = VIBRATION_FAILURE_THRESHOLD - VIBRATION_WARNING_THRESHOLD;
        score = 70 - ((absVib - VIBRATION_WARNING_THRESHOLD) / range) * 40;
    } else { // >= 3.5
        // Scale from 30 down to 0, let's say it hits 0 at a vibration of 4.5
        const failureRangeMax = 4.5;
        const range = failureRangeMax - VIBRATION_FAILURE_THRESHOLD;
        score = 30 - ((absVib - VIBRATION_FAILURE_THRESHOLD) / range) * 30;
    }

    return Math.max(0, Math.round(score)); // Ensure score is between 0 and 100 and an integer
};

export const useDataSimulation = () => {
  const [machines] = useState<Machine[]>(initializeMachines);
  const [selectedMachineId, setSelectedMachineId] = useState<number>(1);
  const [isRunning, setIsRunning] = useState(false);
  const machineStatesRef = useRef<Record<number, MachineState>>({});
  
  const [displayState, setDisplayState] = useState<{data: ChartDataPoint[], status: MaintenanceStatus, latest: SensorDataPoint | null}>({data: [], status: MaintenanceStatus.IDLE, latest: null});
  const [allMachinesSnapshot, setAllMachinesSnapshot] = useState<AllMachinesSnapshot>({});
  const [failureLog, setFailureLog] = useState<FailureLogEntry[]>([]);

  const resetMachineState = useCallback((machine: Machine) => {
    machineStatesRef.current[machine.id] = {
      data: [],
      status: MaintenanceStatus.IDLE,
      time: 0,
      failureTick: Math.floor(MACHINE_LIFESPAN_TICKS * 0.5 + Math.random() * (MACHINE_LIFESPAN_TICKS * 0.5)),
      baseProfile: BASE_PROFILES[machine.type],
    };
  }, []);

  const generateNewDataPoint = useCallback((machine: Machine, state: MachineState): SensorDataPoint => {
    state.time++;
    const isFailing = state.time > state.failureTick - FAILURE_STATE_DURATION;
    const degradationMultiplier = isFailing ? (state.time - (state.failureTick - FAILURE_STATE_DURATION)) : 0;

    const profile = state.baseProfile;
    const vib_amp = profile.vibration + degradationMultiplier * profile.degradation.vibration;
    
    const vibration = (Math.sin(state.time / 5) * vib_amp) + (Math.random() - 0.5) * 0.2 * vib_amp;
    const temperature = profile.temp + degradationMultiplier * profile.degradation.temp + (Math.random() - 0.5) * 5;
    const current = profile.current + degradationMultiplier * profile.degradation.current + (Math.random() - 0.5);
    const torque = profile.torque + degradationMultiplier * profile.degradation.torque + (Math.random() - 0.5) * 2;
    const total_working_hours = state.data.length / 4; // Assuming 4 samples/hour

    return { time: state.time, vibration, temperature, current, torque, total_working_hours };
  }, []);

  const updateStatus = (latestValue: number): MaintenanceStatus => {
    if (Math.abs(latestValue) > VIBRATION_FAILURE_THRESHOLD) return MaintenanceStatus.FAILURE_IMMINENT;
    if (Math.abs(latestValue) > VIBRATION_WARNING_THRESHOLD) return MaintenanceStatus.WARNING;
    return MaintenanceStatus.HEALTHY;
  };

  // Effect for running the simulation interval
  useEffect(() => {
    if (!isRunning) return;

    const intervalId = setInterval(() => {
      const newSnapshot: AllMachinesSnapshot = {};
      
      machines.forEach(machine => {
        const state = machineStatesRef.current[machine.id];
        const previousStatus = state.status;
        let newDataPoint = generateNewDataPoint(machine, state);
        let failureDetails = "Critical vibration spike detected.";
        
        // Add a 1% chance of a sudden, catastrophic failure for healthy machines.
        if (state.status === MaintenanceStatus.HEALTHY && Math.random() < 0.01) {
            console.log(`%cCatastrophic failure triggered for Machine ID: ${machine.id}`, 'color: red; font-weight: bold;');
            failureDetails = "Sudden catastrophic component failure.";
            
            // Override the generated data to simulate a sudden, severe spike.
            const spikeVibration = 4.0 + Math.random();
            newDataPoint = {
                ...newDataPoint,
                vibration: newDataPoint.vibration > 0 ? spikeVibration : -spikeVibration,
                temperature: newDataPoint.temperature + 25, // Sudden heat spike
                current: newDataPoint.current * 1.8,       // Current surge
                torque: newDataPoint.torque * 0.5,        // Torque drops from seizure
            };
        }
        
        state.data.push(newDataPoint);
        if (state.data.length > MAX_DATA_POINTS_PER_MACHINE) {
          state.data.shift();
        }

        // The default status logic is based on a simple vibration threshold.
        const newStatus = updateStatus(newDataPoint.vibration);
        state.status = newStatus;

        // To use your custom model instead of the simple thresholding logic,
        // comment out the two lines above and uncomment the block below.
        /*
        (async () => {
            const predictedStatus = await runCustomModelPrediction(state.data);
            state.status = predictedStatus;
        })();
        */

        // Check for transition to failure state to log it
        if (state.status === MaintenanceStatus.FAILURE_IMMINENT && previousStatus !== MaintenanceStatus.FAILURE_IMMINENT) {
            const newLogEntry: FailureLogEntry = {
              id: Date.now() + machine.id,
              timestamp: new Date().toLocaleTimeString(),
              machineId: machine.id,
              line: machine.line,
              machineType: machine.type,
              details: failureDetails,
              failureData: {
                vibration: newDataPoint.vibration,
                temperature: newDataPoint.temperature,
                current: newDataPoint.current,
                torque: newDataPoint.torque,
              },
            };
            setFailureLog(prevLog => [newLogEntry, ...prevLog]);
        }

        const healthScore = calculateHealthScore(newDataPoint.vibration);
        newSnapshot[machine.id] = {
            latest: state.data[state.data.length - 1] ?? null,
            status: state.status,
            healthScore: healthScore,
        };
      });

      setAllMachinesSnapshot(newSnapshot);
      
      const selectedState = machineStatesRef.current[selectedMachineId];
      if (selectedState) {
        const chartData = selectedState.data.map(d => ({ time: d.time, rawVibration: d.vibration }));
        setDisplayState({ data: chartData, status: selectedState.status, latest: selectedState.data[selectedState.data.length - 1] ?? null });
      }

    }, SIMULATION_INTERVAL);

    return () => clearInterval(intervalId);
  }, [isRunning, machines, generateNewDataPoint, selectedMachineId]);
  
  // Effect to synchronize the display state when the selected machine changes
  useEffect(() => {
    const selectedState = machineStatesRef.current[selectedMachineId];
    if (selectedState) {
      const chartData = selectedState.data.map(d => ({ time: d.time, rawVibration: d.vibration }));
      const latest = selectedState.data[selectedState.data.length - 1] ?? null;
      setDisplayState({ data: chartData, status: selectedState.status, latest });
    } else {
      // Handles the initial state before simulation starts
      setDisplayState({ data: [], status: MaintenanceStatus.IDLE, latest: null });
    }
  }, [selectedMachineId]);

  const start = () => {
    if(Object.keys(machineStatesRef.current).length === 0) {
       machines.forEach(m => resetMachineState(m));
       const initialSnapshot: AllMachinesSnapshot = {};
       machines.forEach(m => {
           const initialData: SensorDataPoint[] = [];
           for (let i = 0; i < 20; i++) {
               initialData.push(generateNewDataPoint(m, machineStatesRef.current[m.id]));
           }
            machineStatesRef.current[m.id].data = initialData;
            const healthyStatus = MaintenanceStatus.HEALTHY;
            machineStatesRef.current[m.id].status = healthyStatus;
            const latestData = initialData[initialData.length - 1] ?? null;
            initialSnapshot[m.id] = {
                latest: latestData,
                status: healthyStatus,
                healthScore: latestData ? calculateHealthScore(latestData.vibration) : 100
            }
       });
       setAllMachinesSnapshot(initialSnapshot);
    }
    setIsRunning(true);
  };
  
  const stop = () => setIsRunning(false);

  const reset = () => {
    setIsRunning(false);
    machines.forEach(resetMachineState);
    setDisplayState({ data: [], status: MaintenanceStatus.IDLE, latest: null });
    setAllMachinesSnapshot({});
    setFailureLog([]);
  };
  
  const getPredictedData = (machine: Machine): ChartDataPoint[] => {
    const state = machineStatesRef.current[machine.id];
    if (!state || state.data.length < 5) return [];

    const lastPoints = state.data.slice(-5).map(d => d.vibration);
    const lastValue = lastPoints[lastPoints.length - 1];
    const trend = (lastValue - lastPoints[0]) / lastPoints.length;

    const predictions: ChartDataPoint[] = [];
    let nextValue = lastValue;
    
    for (let i = 1; i <= PREDICTION_HORIZON; i++) {
      nextValue += trend;
      const predictedTime = state.time + i;
      const sineComponent = Math.sin(predictedTime / 5) * (state.baseProfile.vibration + (isFailing(state) ? (state.time - state.failureTick + FAILURE_STATE_DURATION) * state.baseProfile.degradation.vibration : 0));
      const predictedPoint = nextValue + sineComponent * 0.2;

      predictions.push({ time: predictedTime, predictedVibration: predictedPoint });
    }
    return predictions;
  };
  
  const isFailing = (state: MachineState) => state.time > state.failureTick - FAILURE_STATE_DURATION;
  
  const selectedMachine = machines.find(m => m.id === selectedMachineId)!;
  const fullChartData = [...displayState.data, ...getPredictedData(selectedMachine)];

  return {
    machines,
    selectedMachine,
    setSelectedMachineId,
    chartData: fullChartData,
    latestSensorData: displayState.latest,
    allMachinesSnapshot,
    failureLog,
    status: displayState.status,
    isRunning,
    start,
    stop,
    reset,
  };
};
