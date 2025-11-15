# Industrial IoT Digital Twin for Predictive Maintenance

[![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/tailwind_css-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/three.js-black?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Recharts](https://img.shields.io/badge/recharts-blue?style=for-the-badge)](https://recharts.org/)

This project is a sophisticated digital twin dashboard for an industrial IoT setting, specifically designed for predictive maintenance. It simulates a smart factory environment where real-time sensor data from various machines is monitored and analyzed to forecast potential failures, enabling proactive maintenance scheduling.

## ✨ Features

*   **Real-time Data Simulation**: Simulates live sensor data (vibration, temperature, etc.) from multiple machines on a factory floor.
*   **3D Digital Twin Visualization**: An interactive 3D representation of the factory floor, built with Three.js, showing machines in their operational states.
*   **Vibration Analysis**: Utilizes Recharts to display real-time vibration data, a key indicator for machine health.
*   **Predictive Maintenance Alerts**: Implements a failure prediction model that alerts when a machine is at risk of failing.
*   **Machine Status Monitoring**: A comprehensive dashboard to monitor the status of all machines (Healthy, Warning, Failure Imminent).
*   **Maintenance Log**: Logs all maintenance alerts and activities for historical analysis.
*   **Interactive Controls**: Users can start, stop, and reset the simulation, as well as select specific machines for detailed analysis.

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
    git clone https://github.com/google/generative-ai-docs/tree/main/apps/predictive-maintenance-digital-twin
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
├── components/         # React components for different parts of the dashboard
├── hooks/              # Custom React hooks (e.g., for data simulation)
├── services/           # Services for data processing and AI integration
├── public/             # Static assets
├── App.tsx             # Main application component
├── index.tsx           # Entry point of the React application
└── ...
```

## 📸 Screenshots

*(Add your screenshots here to showcase the application)*

*Example:*
![Dashboard Screenshot](https://via.placeholder.com/800x450.png?text=Dashboard+Screenshot)

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
