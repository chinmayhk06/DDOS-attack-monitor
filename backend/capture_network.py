from scapy.all import sniff, IP, TCP, UDP
from collections import defaultdict
import time
import threading

# Global flow storage
flows = defaultdict(lambda: {
    'packets': [],
    'start_time': None,
    'end_time': None,
    'fwd_packets': [],
    'bwd_packets': [],
    'source_ip': None,
    'dest_ip': None,
    'source_port': None,
    'dest_port': None,
    'protocol': None
})

flows_lock = threading.Lock()

def get_flow_key(packet):
    """
    Create unique identifier for a flow
    Flow = communication between two IPs
    """
    if IP not in packet:
        return None
    
    src_ip = packet[IP].src
    dst_ip = packet[IP].dst
    protocol = packet[IP].proto
    
    src_port = 0
    dst_port = 0
    
    if TCP in packet:
        src_port = packet[TCP].sport
        dst_port = packet[TCP].dport
    elif UDP in packet:
        src_port = packet[UDP].sport
        dst_port = packet[UDP].dport
    
    # Create bidirectional flow key
    endpoints = tuple(sorted([(src_ip, src_port), (dst_ip, dst_port)]))
    flow_key = endpoints + (protocol,)
    
    return flow_key

def packet_handler(packet):
    """
    Called for every packet captured
    """
    flow_key = get_flow_key(packet)
    if not flow_key:
        return
    
    with flows_lock:
        flow = flows[flow_key]
        
        # Initialize flow
        if flow['start_time'] is None:
            flow['start_time'] = time.time()
            flow['first_src'] = packet[IP].src
            flow['source_ip'] = packet[IP].src
            flow['dest_ip'] = packet[IP].dst
            flow['protocol'] = packet[IP].proto
            
            if TCP in packet:
                flow['source_port'] = packet[TCP].sport
                flow['dest_port'] = packet[TCP].dport
            elif UDP in packet:
                flow['source_port'] = packet[UDP].sport
                flow['dest_port'] = packet[UDP].dport
        
        # Update end time
        flow['end_time'] = time.time()
        
        # Add packet
        flow['packets'].append(packet)
        
        # Determine direction
        if packet[IP].src == flow['first_src']:
            flow['fwd_packets'].append(packet)
        else:
            flow['bwd_packets'].append(packet)

def start_capture():
    """
    Start capturing packets
    Note: Requires root/admin privileges
    """
    print('🌐 Starting packet capture...')
    print('⚠️  Note: You may need to run with sudo/admin privileges')
    
    try:
        sniff(
            prn=packet_handler,
            filter="ip",  # Only capture IP packets
            store=False   # Don't store in memory (streaming)
        )
    except PermissionError:
        print('❌ ERROR: Permission denied. Run with sudo!')
        print('   Example: sudo python app.py')
    except Exception as e:
        print(f'❌ ERROR: {e}')

def get_recent_flows():
    """
    Get flows that are ready for analysis
    (flows that have been idle for 5+ seconds)
    """
    current_time = time.time()
    ready_flows = []
    
    with flows_lock:
        flows_to_remove = []
        
        for flow_key, flow in flows.items():
            # If flow has been idle for 5 seconds, it's ready
            if flow['end_time'] and (current_time - flow['end_time']) > 5:
                ready_flows.append(flow.copy())
                flows_to_remove.append(flow_key)
        
        # Remove processed flows
        for flow_key in flows_to_remove:
            del flows[flow_key]
    
    return ready_flows

def get_active_flow_count():
    """Get number of currently active flows"""
    with flows_lock:
        return len(flows)