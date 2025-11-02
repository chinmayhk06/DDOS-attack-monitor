// src/hooks/useRealTimeData.js
// Custom Hook for Real-Time Data from Python Backend

import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  fetchAttackData, 
  fetchStatistics, 
  fetchAttackTypeDistribution, 
  fetchTrafficData,
  connectWebSocket 
} from '../services/api';

export const useRealTimeData = () => {
  const [stats, setStats] = useState({
    totalAttacks: 0,
    activeThreats: 0,
    blockedIPs: 0,
    networkHealth: 100
  });
  
  const [attackTypeData, setAttackTypeData] = useState([]);
  const [trafficData, setTrafficData] = useState([]);
  const [recentAttacks, setRecentAttacks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef(null);

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    
    try {
      const [statsData, attackTypes, traffic, attacks] = await Promise.all([
        fetchStatistics(),
        fetchAttackTypeDistribution(),
        fetchTrafficData(),
        fetchAttackData()
      ]);
      
      if (statsData) {
        setStats(statsData);
      }
      
      if (attackTypes) {
        setAttackTypeData(attackTypes);
      }
      
      if (traffic) {
        setTrafficData(traffic);
      }
      
      if (attacks) {
        const transformedAttacks = attacks.map(attack => ({
          targetCountry: extractCountryFromIP(attack.target),
          targetLat: attack.targetLat || getRandomCoordinate('lat'),
          targetLon: attack.targetLng || getRandomCoordinate('lon'),
          targetIP: attack.target,
          sourceIP: attack.source,
          type: attack.type,
          volume: attack.confidence || Math.random() * 100,
          severity: attack.severity,
          time: attack.time,
          confidence: attack.confidence
        }));
        setRecentAttacks(transformedAttacks);
      }
      
      setIsConnected(true);
    } catch (error) {
      console.error('Failed to load initial data:', error);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
    
    const ws = connectWebSocket((data) => {
      console.log('WebSocket message received:', data.type);
      
      switch (data.type) {
        case 'new_attack':
          if (data.attack) {
            const transformedAttack = {
              targetCountry: extractCountryFromIP(data.attack.target),
              targetLat: data.attack.targetLat || getRandomCoordinate('lat'),
              targetLon: data.attack.targetLng || getRandomCoordinate('lon'),
              targetIP: data.attack.target,
              sourceIP: data.attack.source,
              type: data.attack.type,
              volume: data.attack.confidence || Math.random() * 100,
              severity: data.attack.severity,
              time: data.attack.time,
              confidence: data.attack.confidence
            };
            
            setRecentAttacks(prev => [transformedAttack, ...prev.slice(0, 99)]);
            
            setStats(prev => ({
              ...prev,
              totalAttacks: prev.totalAttacks + 1
            }));
          }
          break;
          
        case 'stats_update':
          if (data.stats) {
            setStats(data.stats);
          }
          break;
          
        case 'attack_distribution_update':
          if (data.distribution) {
            setAttackTypeData(data.distribution);
          }
          break;
          
        case 'traffic_update':
          if (data.traffic) {
            setTrafficData(prev => [...prev.slice(1), data.traffic]);
          }
          break;
          
        case 'connection_response':
          console.log('WebSocket connection confirmed:', data.status);
          setIsConnected(data.status === 'connected');
          break;
          
        default:
          console.log('Unknown WebSocket message type:', data.type);
      }
    });
    
    wsRef.current = ws;
    
    const interval = setInterval(loadInitialData, 30000);
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      clearInterval(interval);
    };
  }, [loadInitialData]);

  return {
    stats,
    attackTypeData,
    trafficData,
    recentAttacks,
    isLoading,
    isConnected,
    refresh: loadInitialData
  };
};

const extractCountryFromIP = (ip) => {
  const countries = ['USA', 'UK', 'Germany', 'China', 'Japan', 'Brazil', 'India', 'Australia'];
  return countries[Math.floor(Math.random() * countries.length)];
};

const getRandomCoordinate = (type) => {
  const locations = [
    { lat: 37.0902, lon: -95.7129 },
    { lat: 51.5074, lon: -0.1278 },
    { lat: 51.1657, lon: 10.4515 },
    { lat: 35.8617, lon: 104.1954 },
    { lat: 36.2048, lon: 138.2529 },
    { lat: -14.2350, lon: -51.9253 },
    { lat: 20.5937, lon: 78.9629 },
    { lat: -25.2744, lon: 133.7751 }
  ];
  
  const location = locations[Math.floor(Math.random() * locations.length)];
  return type === 'lat' ? location.lat : location.lon;
};