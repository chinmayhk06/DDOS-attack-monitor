"""
app.py - DDoS detection backend (development-friendly)
- Flask + Flask-SocketIO (threading mode for Windows)
- Simulates attacks for frontend visualization
- ✅ Fixed: uses sourceLng/targetLng for globe compatibility
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import threading
import time
from datetime import datetime
import random

# Import your custom modules (safe to leave even if not fully implemented)
from predict import predict_attack
from capture_network import start_capture, get_recent_flows
from extract_features import extract_features_from_flow

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

socketio = SocketIO(
    app,
    cors_allowed_origins="*",
    async_mode="threading",
    ping_interval=25,
    ping_timeout=60,
)

# ---------------------------
# GLOBAL VARIABLES
# ---------------------------
attack_log = []
statistics = {
    "totalAttacks": 0,
    "activeThreats": 0,
    "blockedIPs": 0,
    "networkHealth": 100,
}

# ---------------------------
# REST API ENDPOINTS
# ---------------------------
@app.route("/api/statistics", methods=["GET"])
def get_statistics():
    return jsonify(statistics)


@app.route("/api/attacks/recent", methods=["GET"])
def get_recent_attacks():
    return jsonify(attack_log[:20])


@app.route("/api/attacks/distribution", methods=["GET"])
def get_attack_distribution():
    distribution = {}
    for attack in attack_log:
        attack_type = attack.get("type", "Unknown")
        distribution[attack_type] = distribution.get(attack_type, 0) + 1
    return jsonify([{"name": k, "value": v} for k, v in distribution.items()])


@app.route("/api/traffic", methods=["GET"])
def get_traffic_data():
    data = []
    for i in range(24):
        data.append(
            {
                "time": f"{i:02d}:00",
                "attack": len(
                    [a for a in attack_log if int(a.get("time", "00:00:00").split(":")[0]) == i]
                ),
                "normal": 400,
            }
        )
    return jsonify(data)


@app.route("/api/predict", methods=["POST"])
def predict():
    try:
        data = request.json
        result = predict_attack(data)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({"status": "ok", "message": "Backend is running!"})


# ---------------------------
# WEBSOCKET EVENTS
# ---------------------------
@socketio.on("connect")
def handle_connect():
    print("✅ Client connected via WebSocket")
    emit("stats_update", {"type": "stats_update", "data": statistics})


@socketio.on("disconnect")
def handle_disconnect():
    print("❌ Client disconnected")


# ---------------------------
# NETWORK MONITORING THREAD
# ---------------------------
def network_monitoring_thread():
    print("🔍 Starting network monitoring...")
    try:
        capture_thread = threading.Thread(target=start_capture, daemon=True)
        capture_thread.start()
    except Exception as e:
        print("⚠️ Failed to start capture thread:", e)

    while True:
        time.sleep(5)
        try:
            flows = get_recent_flows()
        except Exception as e:
            flows = []
            print("⚠️ get_recent_flows error:", e)

        for flow in flows:
            features = extract_features_from_flow(flow)
            if not features:
                continue
            prediction = predict_attack(features)
            if prediction.get("attack_name") and prediction["attack_name"] != "Benign":
                attack_record = {
                    "time": datetime.now().strftime("%H:%M:%S"),
                    "type": prediction["attack_name"],
                    "source": flow.get("source_ip", "Unknown"),
                    "target": flow.get("dest_ip", "Unknown"),
                    "severity": "high"
                    if prediction.get("confidence_score", 0) > 90
                    else "medium"
                    if prediction.get("confidence_score", 0) > 70
                    else "low",
                    "confidence": round(prediction.get("confidence_score", 0.0), 1),
                    "sourceLat": 0,
                    "sourceLng": 0,
                    "targetLat": 0,
                    "targetLng": 0,
                }

                attack_log.insert(0, attack_record)
                attack_log[:] = attack_log[:100]

                statistics["totalAttacks"] += 1
                statistics["activeThreats"] = min(50, statistics["activeThreats"] + 1)

                socketio.emit("new_attack", {"type": "new_attack", "attack": attack_record})
                socketio.emit("stats_update", {"type": "stats_update", "data": statistics})
                print(f"🚨 Attack detected: {attack_record['type']} from {attack_record['source']}")


# ---------------------------
# SIMULATED ATTACK EMITTER
# ---------------------------
def random_ip():
    return ".".join(str(random.randint(1, 254)) for _ in range(4))


def random_location():
    return (round(random.uniform(-60, 70), 4), round(random.uniform(-180, 180), 4))


def simulated_attack_emitter():
    print("🧪 Starting simulated attack emitter (demo mode)...")
    severities = ["low", "medium", "high", "critical"]
    while True:
        time.sleep(3)
        src_lat, src_lng = random_location()
        dst_lat, dst_lng = random_location()
        record = {
            "time": datetime.now().strftime("%H:%M:%S"),
            "type": random.choice(["Syn", "UDP", "DrDoS_NTP", "WebDDoS"]),
            "source": random_ip(),
            "target": random_ip(),
            "severity": random.choice(severities),
            "confidence": round(random.uniform(70, 99.9), 1),
            "sourceLat": src_lat,
            "sourceLng": src_lng,
            "targetLat": dst_lat,
            "targetLng": dst_lng,
        }

        attack_log.insert(0, record)
        attack_log[:] = attack_log[:100]
        statistics["totalAttacks"] += 1
        statistics["activeThreats"] = min(50, statistics["activeThreats"] + 1)

        socketio.emit("new_attack", {"type": "new_attack", "attack": record})
        socketio.emit("stats_update", {"type": "stats_update", "data": statistics})
        print(f"🧪 Simulated attack emitted: {record['type']} {record['source']} -> {record['target']}")


# ---------------------------
# START THREADS & RUN SERVER
# ---------------------------
monitoring_thread = threading.Thread(target=network_monitoring_thread, daemon=True)
monitoring_thread.start()

sim_thread = threading.Thread(target=simulated_attack_emitter, daemon=True)
sim_thread.start()

if __name__ == "__main__":
    print("🚀 Starting DDoS Detection Backend...")
    print("📡 API available at: http://localhost:5000")
    print("🔌 WebSocket available at: ws://localhost:5000 (Socket.IO)")
    print("\n💡 Press Ctrl+C to stop\n")

    socketio.run(app, host="127.0.0.1", port=5000, debug=True, allow_unsafe_werkzeug=True)
