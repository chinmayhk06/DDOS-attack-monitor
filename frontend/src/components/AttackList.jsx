// src/components/AttackList.jsx
import React from 'react';

const AttackList = ({ attacks }) => {
  const recentAttacks = attacks.slice(-10).reverse();

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
      <h3 className="text-white font-semibold mb-4 flex items-center">
        <span className="w-2 h-2 bg-red-500 rounded-full mr-2 animate-pulse" />
        Live Attacks
      </h3>
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {recentAttacks.length === 0 ? (
          <div className="text-gray-500 text-sm text-center py-8">
            No attacks detected yet
          </div>
        ) : (
          recentAttacks.map((attack, idx) => (
            <div key={idx} className="bg-gray-900 rounded p-3 border border-gray-700 hover:border-gray-600 transition-colors">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{attack.targetCountry}</span>
                  <span className={`px-2 py-1 rounded text-xs ${
                    attack.severity === 'critical' ? 'bg-red-500' :
                    attack.severity === 'high' ? 'bg-orange-500' : 'bg-yellow-500'
                  } text-white`}>
                    {attack.severity.toUpperCase()}
                  </span>
                </div>
                <span className="text-gray-400 text-sm">{attack.time}</span>
              </div>
              <div className="text-gray-300 text-sm">
                <div>Type: {attack.type}</div>
                <div>Volume: {attack.volume} Gbps</div>
                <div>Target: {attack.targetIP}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AttackList;