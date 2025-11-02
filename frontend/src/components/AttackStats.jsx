// src/components/AttackStats.jsx
import React from 'react';
import StatCard from './StatCard';

const AttackStats = ({ attacks }) => {
  const totalAttacks = attacks.length;
  const criticalAttacks = attacks.filter(a => a.severity === 'critical').length;
  const avgVolume = attacks.length > 0 
    ? (attacks.reduce((sum, a) => sum + parseFloat(a.volume || 0), 0) / attacks.length).toFixed(1)
    : 0;
  const activeCountries = new Set(attacks.map(a => a.targetCountry)).size;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <StatCard title="Total Attacks" value={totalAttacks} color="blue" />
      <StatCard title="Critical" value={criticalAttacks} color="red" />
      <StatCard title="Avg Volume" value={`${avgVolume} Gbps`} color="yellow" />
      <StatCard title="Countries" value={activeCountries} color="green" />
    </div>
  );
};

export default AttackStats;