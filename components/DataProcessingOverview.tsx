// FIX: Replaced placeholder content with a complete and functional DataProcessingOverview component.
import React from 'react';

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-xl font-semibold text-cyan-400 mt-6 mb-3">{children}</h3>
);

const ListItem: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <li className="mb-1">{children}</li>
);

const CodeBlock: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <pre className="bg-gray-900 p-4 rounded-md text-sm text-gray-300 my-4 overflow-x-auto">
        <code>
            {children}
        </code>
    </pre>
)

const DataProcessingOverview: React.FC = () => {
  return (
    <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border-t-0 border-gray-700 text-gray-300 rounded-t-none">
      <h2 className="text-2xl font-bold text-center text-cyan-400 mb-6">Data Processing &amp; Model Pipeline</h2>
      
      <p>The core of this predictive maintenance system lies in its ability to process raw sensor data and transform it into actionable insights. This involves a multi-stage pipeline, from data generation to model prediction.</p>

      <SectionTitle>1. Synthetic Data Generation</SectionTitle>
      <p>To train and validate a robust predictive model without real failure data, we first generate a synthetic dataset that mimics industrial conditions.</p>
      <ul className="list-disc list-inside mt-2">
        <ListItem><strong>Baseline Profiles:</strong> Each machine type has a unique "healthy" operational profile (e.g., normal temperature, vibration).</ListItem>
        <ListItem><strong>Degradation Simulation:</strong> A failure event is scheduled at a random point in the machine's lifespan. As this point approaches, sensor values gradually deviate from the baseline, simulating wear and tear.</ListItem>
        <ListItem><strong>Stochastic Noise:</strong> Random noise is added to simulate real-world sensor fluctuations and operational variability.</ListItem>
        <ListItem><strong>Balanced Dataset:</strong> The simulation ensures a specific percentage of the data represents a "failing" state, crucial for training a classifier.</ListItem>
      </ul>

      <SectionTitle>2. Preprocessing &amp; Cleaning</SectionTitle>
      <p>Raw data is rarely clean. While our simulation is controlled, a real-world pipeline would include:</p>
      <ul className="list-disc list-inside mt-2">
          <ListItem>Handling missing values (e.g., via interpolation).</ListItem>
          <ListItem>Outlier detection and removal (e.g., using statistical methods).</ListItem>
          <ListItem>Data scaling (e.g., standardization) to ensure all features have a similar scale, which is important for many machine learning models.</ListItem>
      </ul>

      <SectionTitle>3. Feature Engineering</SectionTitle>
      <p>We transform raw data into features that better represent the underlying state of the machine.</p>
        <ul className="list-disc list-inside mt-2">
          <ListItem><strong>Time-Domain Features:</strong> Calculating rolling statistics (mean, std dev, max) over a time window to capture trends.</ListItem>
          <ListItem><strong>Frequency-Domain Features (Advanced):</strong> Using Fast Fourier Transform (FFT) on vibration data to identify specific frequencies associated with faults.</ListItem>
      </ul>
      
      <SectionTitle>4. Predictive Model (LSTM)</SectionTitle>
      <p>A Long Short-Term Memory (LSTM) network is chosen for its suitability for time-series data.</p>
       <ul className="list-disc list-inside mt-2">
          <ListItem><strong>Sequence Creation:</strong> The data is shaped into sequences (e.g., using the last 50 data points to predict the state of the 51st).</ListItem>
          <ListItem><strong>Model Architecture:</strong> A typical architecture includes LSTM layers to learn temporal patterns, followed by Dense layers for classification (predicting "healthy" vs. "failing").</ListItem>
          <ListItem><strong>Prediction:</strong> In this demo, a simplified trend-based prediction is used for visualization, while the full LSTM model is part of the accompanying Python project.</ListItem>
      </ul>
      
      <SectionTitle>5. Integrating Your Custom Model (Guide)</SectionTitle>
        <p>
          This simulation is designed for you to plug in your own predictive model. The integration point is located in the 
          <code className="bg-gray-700 text-cyan-300 px-1 py-0.5 rounded-md text-xs">hooks/useDataSimulation.ts</code> file. 
          Inside, you will find a commented-out section labeled <code className="bg-gray-700 text-cyan-300 px-1 py-0.5 rounded-md text-xs">CUSTOM MODEL INTEGRATION ZONE</code>.
        </p>
        <h4 className="font-semibold mt-4 mb-2 text-gray-200">How It Works</h4>
        <p>
            The simulation loop calls a function to determine the machine's status on every tick. By default, it uses a simple vibration threshold. You can replace this with a call to your own model.
        </p>

        <h4 className="font-semibold mt-4 mb-2 text-gray-200">Option A: Backend API (Recommended)</h4>
        <p>Host your Keras/PyTorch model on a server (e.g., using Flask or FastAPI) and create an API endpoint that accepts sensor data and returns a prediction.</p>
        <CodeBlock>
{`// In useDataSimulation.ts, inside runCustomModelPrediction:

const response = await fetch('https://your-model-api.com/predict', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ instances: [/* sequence data */] })
});
const prediction = await response.json();
// ... then map prediction to status`}
        </CodeBlock>

        <h4 className="font-semibold mt-4 mb-2 text-gray-200">Option B: Client-Side with TensorFlow.js</h4>
        <p>For fully offline applications, you can convert your Keras model to the TensorFlow.js format and run predictions directly in the browser.</p>
        <CodeBlock>
{`// In useDataSimulation.ts, inside runCustomModelPrediction:

// 1. Load the model (once)
const model = await tf.loadLayersModel('path/to/model.json');

// 2. Preprocess data and create a tensor
const inputTensor = tf.tensor([/* sequence data */]);

// 3. Predict
const prediction = model.predict(inputTensor);`}
        </CodeBlock>
        <p className="mt-2">
            Follow the comments in <code className="bg-gray-700 text-cyan-300 px-1 py-0.5 rounded-md text-xs">hooks/useDataSimulation.ts</code> to implement your chosen method.
        </p>

    </div>
  );
};

export default DataProcessingOverview;
