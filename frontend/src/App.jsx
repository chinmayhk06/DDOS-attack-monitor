import React, { useState, useEffect } from 'react';
import Globe from './components/Globe';
import AttackStats from './components/AttackStats';
import AttackList from './components/AttackList';
import AttackCharts from './components/AttackCharts';
import { useRealTimeData } from './hooks/useRealTimeData';
import { generateAttack } from './utils/attackGenerator';

export default function App() {
  const [useRealData, setUseRealData] = useState(false);
  const [simulatedAttacks, setSimulatedAttacks] = useState([]);

  // ✅ Always call the hook (React rule: hooks cannot be conditional)
  const realData = useRealTimeData();
  const { recentAttacks: realAttacks, isLoading, isConnected } = realData;

  // Check if backend is available
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/statistics');
        if (response.ok) {
          console.log('✅ Backend connected - using real data');
          setUseRealData(true);
        } else {
          console.log('⚠️ Backend not available - using simulated data');
          setUseRealData(false);
        }
      } catch (error) {
        console.log('⚠️ Backend not available - using simulated data');
        setUseRealData(false);
      }
    };
    checkBackend();
  }, []);

  // Generate simulated attacks if backend not available
  useEffect(() => {
    if (!useRealData) {
      const initialAttacks = Array.from({ length: 50 }, () => generateAttack());
      setSimulatedAttacks(initialAttacks);

      const interval = setInterval(() => {
        setSimulatedAttacks(prev => [...prev, generateAttack()].slice(-100));
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [useRealData]);

  // Choose between real or simulated data
  const attacks = useRealData ? realAttacks : simulatedAttacks;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <div className="text-white text-xl">Loading Dashboard...</div>
          <div className="text-gray-400 text-sm mt-2">Connecting to backend...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                DDoS Attack Monitor
              </h1>
              <p className="text-gray-400">Real-time global threat tracking</p>
            </div>
            <div className="flex items-center gap-4">
              {/* Connection Status */}
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${
                  useRealData && isConnected
                    ? 'bg-green-500/10 border-green-500/30'
                    : 'bg-yellow-500/10 border-yellow-500/30'
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full animate-pulse ${
                    useRealData && isConnected
                      ? 'bg-green-400'
                      : 'bg-yellow-400'
                  }`}
                />
                <span
                  className={`text-sm font-semibold ${
                    useRealData && isConnected
                      ? 'text-green-400'
                      : 'text-yellow-400'
                  }`}
                >
                  {useRealData && isConnected
                    ? 'Live Data'
                    : 'Simulated Data'}
                </span>
              </div>
              <div className="text-gray-400 text-sm">
                {new Date().toLocaleTimeString()}
              </div>
            </div>
          </div>
        </header>

        {/* Statistics */}
        <AttackStats attacks={attacks} />

        {/* Globe and List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2 bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-white font-semibold mb-4">Global Attack Map</h3>
            <div className="h-96">
              <Globe attacks={attacks} />
            </div>
          </div>
          <div>
            <AttackList attacks={attacks} />
          </div>
        </div>

        {/* Charts */}
        <AttackCharts attacks={attacks} />

        {/* Footer */}
        <footer className="mt-8 pt-6 border-t border-gray-700 text-center text-gray-400 text-sm">
          <p>
            {useRealData && isConnected
              ? '🤖 Powered by XGBoost ML Model | CIC-DDoS2019 Dataset | Real-time Detection'
              : '⚠️ Backend not connected - Displaying simulated attack data'}
          </p>
          {!useRealData && (
            <p className="mt-2 text-xs text-gray-500">
              Start the Python Flask backend (python app.py) to see real ML predictions
            </p>
          )}
        </footer>
      </div>
    </div>
  );
}
