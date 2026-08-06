import os
from pymongo import MongoClient
import gridfs

# MongoDB setup
# Set serverSelectionTimeoutMS=5000 so it fails fast if firewall blocks it
MONGO_URI = os.environ.get("MONGO_URI", "mongodb+srv://likhithvijaya_db_user:9mAuSSpANgx7YNm5@cluster0.o5u1iut.mongodb.net/?appName=Cluster0")
if "?" in MONGO_URI:
    MONGO_URI += "&serverSelectionTimeoutMS=5000"
else:
    MONGO_URI += "?serverSelectionTimeoutMS=5000"

# Synchronous client (used mostly because YOLO needs synchronous file access on disk, 
# and FastAPI endpoints can use sync PyMongo for simplicity here)
try:
    mongo_client = MongoClient(MONGO_URI)
    db = mongo_client["vision_ai"]
    fs = gridfs.GridFS(db)
    print("✅ Connected to MongoDB Atlas")
except Exception as e:
    print(f"⚠️ Failed to connect to MongoDB: {e}")
    db = None
    fs = None
