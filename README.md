<p align="center">

  <img src="https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExcXpicjFta2FjbTRyd2F3eXR4aXE3M2Zxbnh1c3o5dXJjYXQ2b3hhciZlcD12MV9naWZzX3NlYXJjaCZjdD1n/gptIDT8E5oT5Hki81N/200.gif" alt="Industrial IoT GIF" width="30%" />
  <img src="https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExcXpicjFta2FjbTRyd2F3eXR4aXE3M2Zxbnh1c3o5dXJjYXQ2b3hhciZlcD12MV9naWZzX3NlYXJjaCZjdD1n/j6NaTTkaqWS6RoV3qt/200.gif" alt="Cloud IoT GIF" width="30%" />

  <img src="https://user-images.githubusercontent.com/74038190/212751818-13da6fd2-27ca-45c4-9c64-3940ccfa6fd3.gif" alt="Pro Coder GIF" width="30%" />

</p>

# Industrial IoT Digital Twin for Predictive Maintenance

[![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/tailwind_css-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/three.js-black?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Recharts](https://img.shields.io/badge/recharts-blue?style=for-the-badge)](https://recharts.org/)

This project is a sophisticated digital twin dashboard for an industrial IoT setting, specifically designed for predictive maintenance. It simulates a smart factory environment where real-time sensor data from various machines is monitored and analyzed to forecast potential failures, enabling proactive maintenance scheduling.

## ✨ Features

*   **Real-time Data Simulation**: The `useDataSimulation` hook generates realistic sensor data for multiple machines, including vibration, temperature, current, and torque. It simulates machine degradation over time, leading to predictable failures.
*   **3D Digital Twin Visualization**: An interactive 3D representation of the factory floor built with **Three.js**. It displays machines in their operational states, with animations for running, idle, and failure modes. The 3D scene is highly detailed, with realistic machine models, lighting, and a dynamic camera.
*   **Vibration Analysis**: The application uses **Recharts** to display real-time vibration data for the selected machine. This is a key indicator for machine health, and the chart visualizes both raw and predicted vibration data.
*   **Predictive Maintenance Alerts**: A placeholder for a custom model (`runCustomModelPrediction`) is provided to predict machine failures based on sensor data sequences. By default, it uses a simple threshold-based system for alerts. The system can identify and log "Warning" and "Failure Imminent" states.
*   **Machine Status Monitoring**: The dashboard provides a comprehensive overview of the status of all machines, categorized as "Healthy", "Warning", or "Failure Imminent". Users can select individual machines for a more detailed analysis.
*   **Maintenance Log**: All maintenance alerts and activities are logged for historical analysis. This helps in tracking the performance of the predictive maintenance system and identifying recurring issues.
*   **Interactive Controls**: Users can start, stop, and reset the entire factory simulation. They can also select specific machines to view their detailed sensor data and vibration analysis.
*   **Production Metrics**: The dashboard includes a section to monitor key production metrics, such as uptime, downtime, and production output, which are directly affected by machine health.

## 🛠️ Tech Stack

*   **Frontend**: [React](https://reactjs.org/), [TypeScript](https://www.typescriptlang.org/)
*   **Build Tool**: [Vite](https://vitejs.dev/)
*   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
*   **3D Graphics**: [Three.js](https://threejs.org/)
*   **Data Visualization**: [Recharts](https://recharts.org/)

## 🚀 Getting Started

### Prerequisites

*   [Node.js](https://nodejs.org/) (v18 or higher)
*   [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/Mehdi007bond/Predictive_Maintenance_Digital_Twin_Project.git
    cd predictive-maintenance-digital-twin
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Set up your environment variables:
    Create a file named `.env.local` in the root of the project and add the following line:
    ```
    GEMINI_API_KEY=YOUR_API_KEY
    ```
    Replace `YOUR_API_KEY` with your actual Gemini API key.

### Running the Application

To start the development server, run:

```bash
npm run dev
```

The application will be available at `http://localhost:5173`.

## 📂 Project Structure

```
.
├── components/                 # UI Components for the dashboard
│   ├── AllMachinesMonitor.tsx  # Displays a summary status for all machines
│   ├── ControlPanel.tsx        # Contains simulation controls (start, stop, reset)
│   ├── DataProcessingOverview.tsx # Static component explaining the data flow
│   ├── DigitalTwinChart.tsx    # Renders the vibration analysis chart using Recharts
│   ├── FactoryFloor3D.tsx      # Core 3D visualization of the factory using Three.js
│   ├── MaintenanceAdvisor.tsx  # Shows the log of failure predictions
│   ├── ProductionMetrics.tsx   # Displays real-time production metrics
│   ├── RealDataPreview.tsx     # Shows raw sensor data for the selected machine
│   └── TechnicalOverview.tsx   # Static component explaining the tech stack
│
├── hooks/                      # Custom React hooks
│   └── useDataSimulation.ts    # The core logic for the entire application.
│                               # It simulates sensor data, manages machine states,
│                               # and triggers predictive maintenance alerts.
│
├── App.tsx                     # Main application component, lays out the dashboard
├── index.tsx                   # Entry point of the React application
├── types.ts                    # TypeScript type definitions for the project
└── ...
```

## 📸 Screenshots

**Note:** The following is a placeholder image. Please replace it with actual screenshots of the running application to showcase its features.

*Example:*
![Dashboard Screenshot](https://via.placeholder.com/800x450.png?text=Dashboard+Screenshot)

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
