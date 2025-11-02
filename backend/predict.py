import joblib
import pandas as pd
import numpy as np

# Load model once when module imports
try:
    model = joblib.load('cic-ddos2019_xgb_classifier_model.joblib')
    print('✅ ML Model loaded successfully!')
except FileNotFoundError:
    print('❌ ERROR: Model file not found!')
    print('   Make sure "cic-ddos2019_xgb_classifier_model.joblib" is in the backend folder')
    model = None

# Label mapping
LABEL_MAP = {
    0: 'Benign',
    1: 'DrDoS_DNS',
    2: 'DrDoS_LDAP',
    3: 'DrDoS_MSSQL',
    4: 'DrDoS_NTP',
    5: 'DrDoS_NetBIOS',
    6: 'DrDoS_SNMP',
    7: 'DrDoS_UDP',
    8: 'LDAP',
    9: 'MSSQL',
    10: 'NetBIOS',
    11: 'Portmap',
    12: 'Syn',
    13: 'TFTP',
    14: 'UDP',
    15: 'UDP-lag',
    16: 'UDPLag',
    17: 'WebDDoS',
}

# All 77 features in correct order
MODEL_FEATURES = [
    'Protocol', 'Flow Duration', 'Total Fwd Packets', 'Total Backward Packets',
    'Fwd Packets Length Total', 'Bwd Packets Length Total', 'Fwd Packet Length Max',
    'Fwd Packet Length Min', 'Fwd Packet Length Mean', 'Fwd Packet Length Std',
    'Bwd Packet Length Max', 'Bwd Packet Length Min', 'Bwd Packet Length Mean',
    'Bwd Packet Length Std', 'Flow Bytes/s', 'Flow Packets/s', 'Flow IAT Mean',
    'Flow IAT Std', 'Flow IAT Max', 'Flow IAT Min', 'Fwd IAT Total',
    'Fwd IAT Mean', 'Fwd IAT Std', 'Fwd IAT Max', 'Fwd IAT Min', 'Bwd IAT Total',
    'Bwd IAT Mean', 'Bwd IAT Std', 'Bwd IAT Max', 'Bwd IAT Min', 'Fwd PSH Flags',
    'Bwd PSH Flags', 'Fwd URG Flags', 'Bwd URG Flags', 'Fwd Header Length',
    'Bwd Header Length', 'Fwd Packets/s', 'Bwd Packets/s', 'Packet Length Min',
    'Packet Length Max', 'Packet Length Mean', 'Packet Length Std',
    'Packet Length Variance', 'FIN Flag Count', 'SYN Flag Count', 'RST Flag Count',
    'PSH Flag Count', 'ACK Flag Count', 'URG Flag Count', 'CWE Flag Count',
    'ECE Flag Count', 'Down/Up Ratio', 'Avg Packet Size', 'Avg Fwd Segment Size',
    'Avg Bwd Segment Size', 'Fwd Avg Bytes/Bulk', 'Fwd Avg Packets/Bulk',
    'Fwd Avg Bulk Rate', 'Bwd Avg Bytes/Bulk', 'Bwd Avg Packets/Bulk',
    'Bwd Avg Bulk Rate', 'Subflow Fwd Packets', 'Subflow Fwd Bytes',
    'Subflow Bwd Packets', 'Subflow Bwd Bytes', 'Init Fwd Win Bytes',
    'Init Bwd Win Bytes', 'Fwd Act Data Packets', 'Fwd Seg Size Min',
    'Active Mean', 'Active Std', 'Active Max', 'Active Min', 'Idle Mean',
    'Idle Std', 'Idle Max', 'Idle Min'
]

def predict_attack(features):
    """
    Predict if traffic is an attack
    
    Args:
        features: Dictionary with 77 features
    
    Returns:
        Dictionary with prediction_id, attack_name, confidence_score
    """
    if model is None:
        return {
            'error': 'Model not loaded',
            'prediction_id': 0,
            'attack_name': 'Unknown',
            'confidence_score': 0.0
        }
    
    try:
        # Prepare input data
        input_data = {feature: 0 for feature in MODEL_FEATURES}
        
        # Fill with actual values
        for key, value in features.items():
            if key in input_data:
                input_data[key] = value
        
        # Create DataFrame
        input_df = pd.DataFrame([input_data], columns=MODEL_FEATURES)
        input_df = input_df.astype("float64")
        
        # Make prediction
        prediction_id = model.predict(input_df)[0]
        probabilities = model.predict_proba(input_df)[0]
        confidence = probabilities[prediction_id]
        
        result = {
            'prediction_id': int(prediction_id),
            'attack_name': LABEL_MAP.get(int(prediction_id), 'Unknown'),
            'confidence_score': float(confidence) * 100
        }
        
        return result
        
    except Exception as e:
        return {
            'error': str(e),
            'prediction_id': 0,
            'attack_name': 'Error',
            'confidence_score': 0.0
        }
