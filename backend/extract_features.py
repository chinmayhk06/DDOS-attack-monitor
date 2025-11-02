import numpy as np
from scapy.all import IP, TCP, UDP

def extract_features_from_flow(flow):
    """
    Extract 77 features from a flow
    
    Args:
        flow: Dictionary with 'packets', 'fwd_packets', 'bwd_packets'
    
    Returns:
        Dictionary with 77 features, or None if invalid
    """
    packets = flow.get('packets', [])
    fwd_packets = flow.get('fwd_packets', [])
    bwd_packets = flow.get('bwd_packets', [])
    
    if not packets:
        return None
    
    features = {}
    
    # 1. Protocol
    features['Protocol'] = flow.get('protocol', 0)
    
    # 2. Flow Duration
    duration = flow['end_time'] - flow['start_time']
    features['Flow Duration'] = int(duration * 1_000_000)  # microseconds
    
    # 3. Packet counts
    features['Total Fwd Packets'] = len(fwd_packets)
    features['Total Backward Packets'] = len(bwd_packets)
    
    # 4. Packet lengths
    fwd_lengths = [len(pkt) for pkt in fwd_packets]
    bwd_lengths = [len(pkt) for pkt in bwd_packets]
    all_lengths = fwd_lengths + bwd_lengths
    
    features['Fwd Packets Length Total'] = sum(fwd_lengths) if fwd_lengths else 0
    features['Bwd Packets Length Total'] = sum(bwd_lengths) if bwd_lengths else 0
    
    features['Fwd Packet Length Max'] = max(fwd_lengths) if fwd_lengths else 0
    features['Fwd Packet Length Min'] = min(fwd_lengths) if fwd_lengths else 0
    features['Fwd Packet Length Mean'] = np.mean(fwd_lengths) if fwd_lengths else 0
    features['Fwd Packet Length Std'] = np.std(fwd_lengths) if fwd_lengths else 0
    
    features['Bwd Packet Length Max'] = max(bwd_lengths) if bwd_lengths else 0
    features['Bwd Packet Length Min'] = min(bwd_lengths) if bwd_lengths else 0
    features['Bwd Packet Length Mean'] = np.mean(bwd_lengths) if bwd_lengths else 0
    features['Bwd Packet Length Std'] = np.std(bwd_lengths) if bwd_lengths else 0
    
    # 5. Flow rates
    if duration > 0:
        total_bytes = sum(all_lengths)
        features['Flow Bytes/s'] = total_bytes / duration
        features['Flow Packets/s'] = len(packets) / duration
        features['Fwd Packets/s'] = len(fwd_packets) / duration
        features['Bwd Packets/s'] = len(bwd_packets) / duration
    else:
        features['Flow Bytes/s'] = 0
        features['Flow Packets/s'] = 0
        features['Fwd Packets/s'] = 0
        features['Bwd Packets/s'] = 0
    
    # 6. Inter-arrival times (IAT)
    packet_times = [pkt.time for pkt in packets if hasattr(pkt, 'time')]
    if len(packet_times) > 1:
        iats = [(packet_times[i+1] - packet_times[i]) * 1_000_000 for i in range(len(packet_times)-1)]
        features['Flow IAT Mean'] = np.mean(iats)
        features['Flow IAT Std'] = np.std(iats)
        features['Flow IAT Max'] = max(iats)
        features['Flow IAT Min'] = min(iats)
    else:
        features['Flow IAT Mean'] = 0
        features['Flow IAT Std'] = 0
        features['Flow IAT Max'] = 0
        features['Flow IAT Min'] = 0
    
    # Forward IAT
    fwd_times = [pkt.time for pkt in fwd_packets if hasattr(pkt, 'time')]
    if len(fwd_times) > 1:
        fwd_iats = [(fwd_times[i+1] - fwd_times[i]) * 1_000_000 for i in range(len(fwd_times)-1)]
        features['Fwd IAT Total'] = sum(fwd_iats)
        features['Fwd IAT Mean'] = np.mean(fwd_iats)
        features['Fwd IAT Std'] = np.std(fwd_iats)
        features['Fwd IAT Max'] = max(fwd_iats)
        features['Fwd IAT Min'] = min(fwd_iats)
    else:
        features['Fwd IAT Total'] = 0
        features['Fwd IAT Mean'] = 0
        features['Fwd IAT Std'] = 0
        features['Fwd IAT Max'] = 0
        features['Fwd IAT Min'] = 0
    
    # Backward IAT
    bwd_times = [pkt.time for pkt in bwd_packets if hasattr(pkt, 'time')]
    if len(bwd_times) > 1:
        bwd_iats = [(bwd_times[i+1] - bwd_times[i]) * 1_000_000 for i in range(len(bwd_times)-1)]
        features['Bwd IAT Total'] = sum(bwd_iats)
        features['Bwd IAT Mean'] = np.mean(bwd_iats)
        features['Bwd IAT Std'] = np.std(bwd_iats)
        features['Bwd IAT Max'] = max(bwd_iats)
        features['Bwd IAT Min'] = min(bwd_iats)
    else:
        features['Bwd IAT Total'] = 0
        features['Bwd IAT Mean'] = 0
        features['Bwd IAT Std'] = 0
        features['Bwd IAT Max'] = 0
        features['Bwd IAT Min'] = 0
    
    # 7. TCP Flags
    features['Fwd PSH Flags'] = sum(1 for pkt in fwd_packets if TCP in pkt and pkt[TCP].flags & 0x08)
    features['Bwd PSH Flags'] = sum(1 for pkt in bwd_packets if TCP in pkt and pkt[TCP].flags & 0x08)
    features['Fwd URG Flags'] = sum(1 for pkt in fwd_packets if TCP in pkt and pkt[TCP].flags & 0x20)
    features['Bwd URG Flags'] = sum(1 for pkt in bwd_packets if TCP in pkt and pkt[TCP].flags & 0x20)
    
    features['FIN Flag Count'] = sum(1 for pkt in packets if TCP in pkt and pkt[TCP].flags & 0x01)
    features['SYN Flag Count'] = sum(1 for pkt in packets if TCP in pkt and pkt[TCP].flags & 0x02)
    features['RST Flag Count'] = sum(1 for pkt in packets if TCP in pkt and pkt[TCP].flags & 0x04)
    features['PSH Flag Count'] = sum(1 for pkt in packets if TCP in pkt and pkt[TCP].flags & 0x08)
    features['ACK Flag Count'] = sum(1 for pkt in packets if TCP in pkt and pkt[TCP].flags & 0x10)
    features['URG Flag Count'] = sum(1 for pkt in packets if TCP in pkt and pkt[TCP].flags & 0x20)
    features['CWE Flag Count'] = 0
    features['ECE Flag Count'] = 0
    
    # 8. Header lengths
    fwd_header_len = sum(get_header_length(pkt) for pkt in fwd_packets)
    bwd_header_len = sum(get_header_length(pkt) for pkt in bwd_packets)
    features['Fwd Header Length'] = fwd_header_len
    features['Bwd Header Length'] = bwd_header_len
    
    # 9. Packet statistics
    features['Packet Length Min'] = min(all_lengths) if all_lengths else 0
    features['Packet Length Max'] = max(all_lengths) if all_lengths else 0
    features['Packet Length Mean'] = np.mean(all_lengths) if all_lengths else 0
    features['Packet Length Std'] = np.std(all_lengths) if all_lengths else 0
    features['Packet Length Variance'] = np.var(all_lengths) if all_lengths else 0
    
    # 10. Ratios and averages
    features['Down/Up Ratio'] = len(bwd_packets) / len(fwd_packets) if len(fwd_packets) > 0 else 0
    features['Avg Packet Size'] = sum(all_lengths) / len(packets) if packets else 0
    features['Avg Fwd Segment Size'] = sum(fwd_lengths) / len(fwd_packets) if fwd_packets else 0
    features['Avg Bwd Segment Size'] = sum(bwd_lengths) / len(bwd_packets) if bwd_packets else 0
    
    # 11. Bulk features (set to 0 for simplicity)
    features['Fwd Avg Bytes/Bulk'] = 0
    features['Fwd Avg Packets/Bulk'] = 0
    features['Fwd Avg Bulk Rate'] = 0
    features['Bwd Avg Bytes/Bulk'] = 0
    features['Bwd Avg Packets/Bulk'] = 0
    features['Bwd Avg Bulk Rate'] = 0
    
    # 12. Subflow features
    features['Subflow Fwd Packets'] = len(fwd_packets)
    features['Subflow Fwd Bytes'] = sum(fwd_lengths)
    features['Subflow Bwd Packets'] = len(bwd_packets)
    features['Subflow Bwd Bytes'] = sum(bwd_lengths)
    
    # 13. Window sizes
    features['Init Fwd Win Bytes'] = get_tcp_window(fwd_packets[0]) if fwd_packets else 0
    features['Init Bwd Win Bytes'] = get_tcp_window(bwd_packets[0]) if bwd_packets else 0
    
    # 14. Other features
    features['Fwd Act Data Packets'] = len([p for p in fwd_packets if len(p) > 0])
    features['Fwd Seg Size Min'] = min(fwd_lengths) if fwd_lengths else 0
    
    # 15. Active/Idle times (set to 0 for simplicity)
    features['Active Mean'] = 0
    features['Active Std'] = 0
    features['Active Max'] = 0
    features['Active Min'] = 0
    features['Idle Mean'] = 0
    features['Idle Std'] = 0
    features['Idle Max'] = 0
    features['Idle Min'] = 0
    
    return features

def get_header_length(packet):
    """Get total header length"""
    header_len = 0
    if IP in packet:
        header_len += packet[IP].ihl * 4
    if TCP in packet:
        header_len += packet[TCP].dataofs * 4
    elif UDP in packet:
        header_len += 8
    return header_len

def get_tcp_window(packet):
    """Get TCP window size"""
    if TCP in packet:
        return packet[TCP].window
    return 0