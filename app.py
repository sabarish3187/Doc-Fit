from flask import Flask, jsonify, send_from_directory
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="/static")
app.config["MAX_CONTENT_LENGTH"] = 25 * 1024 * 1024  # safety limit if upload endpoints are added


@app.get("/")
def home():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/health")
def health():
    return jsonify({"status": "ok", "app": "DocFit"})


@app.errorhandler(413)
def file_too_large(_error):
    return jsonify({"error": "File is too large. Please choose a file under 20 MB."}), 413


if __name__ == "__main__":
    # Local development server for the hackathon prototype.
    app.run(host="127.0.0.1", port=5000, debug=True)
