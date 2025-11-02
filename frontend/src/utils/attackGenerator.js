// src/utils/attackGenerator.js

const locations = [
  { country: 'USA', lat: 37.0902, lon: -95.7129 },
  { country: 'UK', lat: 51.5074, lon: -0.1278 },
  { country: 'Germany', lat: 51.1657, lon: 10.4515 },
  { country: 'China', lat: 35.8617, lon: 104.1954 },
  { country: 'Japan', lat: 36.2048, lon: 138.2529 },
  { country: 'Brazil', lat: -14.2350, lon: -51.9253 },
  { country: 'India', lat: 20.5937, lon: 78.9629 },
  { country: 'Australia', lat: -25.2744, lon: 133.7751 },
  { country: 'Canada', lat: 56.1304, lon: -106.3468 },
  { country: 'France', lat: 46.2276, lon: 2.2137 },
  { country: 'Russia', lat: 61.5240, lon: 105.3188 },
  { country: 'South Korea', lat: 35.9078, lon: 127.7669 }
];

const types = ['HTTP Flood', 'SYN Flood', 'UDP Flood', 'DNS Amplification'];
const severities = ['medium', 'high', 'critical'];

export const generateAttack = () => {
  const target = locations[Math.floor(Math.random() * locations.length)];
  
  return {
    targetCountry: target.country,
    targetLat: target.lat,
    targetLon: target.lon,
    targetIP: `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
    type: types[Math.floor(Math.random() * types.length)],
    volume: parseFloat((Math.random() * 100 + 10).toFixed(1)),
    severity: severities[Math.floor(Math.random() * severities.length)],
    time: new Date().toLocaleTimeString()
  };
};