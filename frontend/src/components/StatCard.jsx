// src/components/StatCard.jsx
import React from 'react';

const StatCard = ({ title, value, color }) => {
  const colors = {
    blue: 'bg-blue-500',
    red: 'bg-red-500',
    yellow: 'bg-yellow-500',
    green: 'bg-green-500'
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 hover:border-gray-600 transition-colors">
      <div className="text-gray-400 text-sm mb-2">{title}</div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className={`h-1 ${colors[color]} rounded mt-2`} />
    </div>
  );
};

export default StatCard;