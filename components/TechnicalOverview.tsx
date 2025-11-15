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

const TechnicalOverview: React.FC = () => {
  return (
    <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700 text-gray-300">
      <h2 className="text-2xl font-bold text-center text-cyan-400 mb-6">Technical Overview & Model Details</h2>
      
      <p>This project simulates industrial sensor data across multiple production lines and machine types to study failure patterns and support predictive maintenance. It programmatically generates a balanced time-series dataset with a realistic 4% failing-state prevalence, then performs exploratory analysis and visualization to understand sensor behavior during degradation.</p>

      <SectionTitle>🎯 Purpose</SectionTitle>
      <ul className="list-disc list-inside">
        <ListItem>Anticipate failures with sufficient lead time (~58 hours) to plan maintenance</ListItem>
        <ListItem>Reduce unplanned downtime and optimize maintenance schedules</ListItem>
        <ListItem>Provide a reproducible baseline (data generation + future LSTM modeling) ready for industrial adaptation</ListItem>
        <ListItem>Study degradation patterns across different machine types and production lines</ListItem>
      </ul>

      <SectionTitle>🛠 Technologies Used</SectionTitle>
      <ul className="list-disc list-inside">
        <ListItem><strong>Python 3.x</strong> - Core programming language</ListItem>
        <ListItem><strong>pandas</strong> - Data manipulation and analysis</ListItem>
        <ListItem><strong>numpy</strong> - Numerical computing</ListItem>
        <ListItem><strong>matplotlib &amp; seaborn</strong> - Data visualization</ListItem>
        <ListItem><strong>Jupyter/Colab</strong> - Interactive development environment</ListItem>
        <ListItem><strong>TensorFlow/Keras</strong> - (Planned for LSTM implementation)</ListItem>
      </ul>

      <SectionTitle>📋 Dataset Design</SectionTitle>
      <h4 className="font-semibold mt-4 mb-2 text-gray-200">Entities</h4>
      <ul className="list-disc list-inside">
          <li><strong>4 production lines:</strong> Line_1, Line_2, Line_3, Line_4</li>
          <li><strong>3 machine types per line:</strong> Fraiseuse, Convoyeur, Machine_de_finition</li>
          <li><strong>12 total machines</strong> (4×3)</li>
          <li><strong>Total records:</strong> 60 days × 24 hours × 4 samples/hour × 12 machines = <strong>69,120 rows</strong></li>
      </ul>
       <h4 className="font-semibold mt-4 mb-2 text-gray-200">Columns</h4>
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-400">
                <thead className="text-xs text-cyan-300 uppercase bg-gray-700">
                    <tr>
                        <th scope="col" className="px-4 py-2">Column</th>
                        <th scope="col" className="px-4 py-2">Type</th>
                        <th scope="col" className="px-4 py-2">Description</th>
                    </tr>
                </thead>
                <tbody>
                    <tr className="border-b border-gray-700">
                        <td className="px-4 py-2 font-medium text-gray-200">timestamp</td>
                        <td className="px-4 py-2">datetime</td>
                        <td className="px-4 py-2">Sample timestamp</td>
                    </tr>
                    <tr className="border-b border-gray-700">
                        <td className="px-4 py-2 font-medium text-gray-200">production_line</td>
                        <td className="px-4 py-2">string</td>
                        <td className="px-4 py-2">Line_1..Line_4</td>
                    </tr>
                    <tr className="border-b border-gray-700">
                        <td className="px-4 py-2 font-medium text-gray-200">machine_id</td>
                        <td className="px-4 py-2">int</td>
                        <td className="px-4 py-2">1..12</td>
                    </tr>
                     <tr className="border-b border-gray-700">
                        <td className="px-4 py-2 font-medium text-gray-200">machine_type</td>
                        <td className="px-4 py-2">string</td>
                        <td className="px-4 py-2">Fraiseuse | Convoyeur | Machine_de_finition</td>
                    </tr>
                    <tr className="border-b border-gray-700">
                        <td className="px-4 py-2 font-medium text-gray-200">temperature</td>
                        <td className="px-4 py-2">float</td>
                        <td className="px-4 py-2">Temperature (°C)</td>
                    </tr>
                     <tr className="border-b border-gray-700">
                        <td className="px-4 py-2 font-medium text-gray-200">vibration</td>
                        <td className="px-4 py-2">float</td>
                        <td className="px-4 py-2">Vibration measurement</td>
                    </tr>
                    <tr className="border-b border-gray-700">
                        <td className="px-4 py-2 font-medium text-gray-200">failure</td>
                        <td className="px-4 py-2">int</td>
                        <td className="px-4 py-2">0 (healthy), 1 (failing-state window)</td>
                    </tr>
                </tbody>
            </table>
        </div>

      <SectionTitle>🧠 Method Overview (Current + Planned)</SectionTitle>
      <ul className="list-disc list-inside">
          <ListItem><strong>Data Generation:</strong> Realistic sensor signals with machine-specific degradation profiles.</ListItem>
          <ListItem><strong>EDA:</strong> Understanding distributions, correlations, and failure patterns.</ListItem>
          <ListItem><strong>Sequence Modeling (Planned):</strong> LSTM with temporal windows to classify failing states.</ListItem>
          <ListItem><strong>Evaluation (Planned):</strong> AUROC/AUPRC/F1 metrics and per-segment analysis (line/type).</ListItem>
      </ul>

      <SectionTitle>🚀 How to Run the Python Project</SectionTitle>
        <p>The underlying data simulation logic is based on a Python project. You can find it and run it locally:</p>
        <CodeBlock>
            git clone https://github.com/Mehdi007bond/Predictive_maintenance_Project.git<br/>
            cd Predictive_maintenance_Project<br/>
            pip install pandas numpy matplotlib seaborn jupyter<br/>
            jupyter notebook Predictive_maintenance_Project_.ipynb
        </CodeBlock>

      <SectionTitle>🛠 Future Work (Roadmap)</SectionTitle>
      <ul className="list-disc list-inside">
        <ListItem><strong>Feature Engineering:</strong> Add train/validation splits and rolling window features.</ListItem>
        <ListItem><strong>LSTM Implementation:</strong> Build sequence models with temporal windows for failure classification.</ListItem>
        <ListItem><strong>Time-series Features:</strong> Sliding windows, statistical aggregations, trend analysis.</ListItem>
        <ListItem><strong>RUL Extension:</strong> Extend to Remaining Useful Life regression framing.</ListItem>
        <ListItem><strong>Real-time Monitoring:</strong> Add dashboards and streaming prediction capabilities.</ListItem>
      </ul>
    </div>
  );
};

export default TechnicalOverview;
