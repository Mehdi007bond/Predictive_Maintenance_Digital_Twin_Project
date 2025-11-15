export enum MachineType {
  FRAISEUSE = 'Fraiseuse',
  CONVOYEUR = 'Convoyeur',
  MACHINE_DE_FINITION = 'Machine de finition',
}

export interface Machine {
  id: number;
  line: number;
  type: MachineType;
}

export interface SensorDataPoint {
  time: number;
  vibration: number;
  temperature: number;
  current: number;
  torque: number;
  total_working_hours: number;
}

export interface ChartDataPoint {
  time: number;
  rawVibration?: number;
  predictedVibration?: number;
}

export enum MaintenanceStatus {
  IDLE = 'IDLE',
  HEALTHY = 'HEALTHY',
  WARNING = 'WARNING',
  FAILURE_IMMINENT = 'FAILURE IMMINENT',
}

export interface FailureLogEntry {
  id: number;
  timestamp: string;
  machineId: number;
  line: number;
  machineType: MachineType;
  details: string;
  failureData: {
    vibration: number;
    temperature: number;
    current: number;
    torque: number;
  };
}