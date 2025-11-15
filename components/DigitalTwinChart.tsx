import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { ChartDataPoint } from '../types';

interface DigitalTwinChartProps {
  data: ChartDataPoint[];
}

const DigitalTwinChart: React.FC<DigitalTwinChartProps> = ({ data }) => {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={data}
        margin={{
          top: 5,
          right: 30,
          left: 0,
          bottom: 5,
        }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
        <XAxis 
          dataKey="time" 
          stroke="#A0AEC0" 
          tick={{ fill: '#A0AEC0' }} 
          label={{ value: 'Time (cycles)', position: 'insideBottom', offset: -15, fill: '#A0AEC0' }}
        />
        <YAxis 
          stroke="#A0AEC0" 
          tick={{ fill: '#A0AEC0' }} 
          label={{ value: 'Vibration Amplitude', angle: -90, position: 'insideLeft', fill: '#A0AEC0' }}
          domain={[-5, 5]}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'rgba(31, 41, 55, 0.8)',
            borderColor: '#4A5568',
            color: '#FFFFFF'
          }}
          labelStyle={{ color: '#E5E7EB' }}
        />
        <Legend wrapperStyle={{ color: '#E5E7EB' }} />
        <Line type="monotone" dataKey="rawVibration" name="Raw Vibration" stroke="#38BDF8" strokeWidth={2} dot={false} isAnimationActive={false} />
        <Line type="monotone" dataKey="predictedVibration" name="LSTM Prediction" stroke="#F472B6" strokeWidth={2} strokeDasharray="5 5" dot={false} isAnimationActive={false} />
        
        <ReferenceLine y={2.5} label={{ value: 'Warning', fill: '#FBBF24', position: 'insideTopLeft' }} stroke="#FBBF24" strokeDasharray="3 3" />
        <ReferenceLine y={-2.5} stroke="#FBBF24" strokeDasharray="3 3" />
        <ReferenceLine y={3.5} label={{ value: 'Failure', fill: '#F87171', position: 'insideTopLeft' }} stroke="#F87171" strokeDasharray="3 3" />
        <ReferenceLine y={-3.5} stroke="#F87171" strokeDasharray="3 3" />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default DigitalTwinChart;
