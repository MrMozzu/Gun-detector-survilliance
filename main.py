import os
import sys
import time
import base64
import requests
import numpy as np
import cv2
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import shutil

# Check python libraries and dependencies
MODEL_URL = "https://huggingface.co/Subh775/Firearm_Detection_Yolov8n/resolve/main/weights/best.pt"
MODEL_DIR = "weights"
MODEL_PATH = os.path.join(MODEL_DIR, "firearm_detection.pt")

def download_model():
    if not os.path.exists(MODEL_DIR):
        os.makedirs(MODEL_DIR)
    
    if not os.path.exists(MODEL_PATH):
        print(f"[*] Downloading pre-trained firearm detection model from Hugging Face...")
        print(f"[*] URL: {MODEL_URL}")
        try:
            response = requests.get(MODEL_URL, stream=True)
            if response.status_code == 200:
                total_size_in_bytes = int(response.headers.get('content-length', 0))
                block_size = 1024 * 1024  # 1 Megabyte
                downloaded = 0
                
                with open(MODEL_PATH, "wb") as f:
                    for data in response.iter_content(block_size):
                        downloaded += len(data)
                        f.write(data)
                        if total_size_in_bytes > 0:
                            percent = (downloaded / total_size_in_bytes) * 100
                            print(f"\r[*] Download progress: {percent:.2f}% ({downloaded / (1024*1024):.1f}MB / {total_size_in_bytes / (1024*1024):.1f}MB)", end="")
                print("\n[+] Model downloaded successfully!")
            else:
                print(f"\n[-] Failed to download weights. Status code: {response.status_code}")
                raise Exception("Weight download failed.")
        except Exception as e:
            print(f"\n[-] Error downloading model: {e}")
            sys.exit(1)

# Ensure weights are present
download_model()

# Now import YOLO from ultralytics (loaded after verifying requirements and weights)
try:
    from ultralytics import YOLO
    print("[*] Loading YOLOv8 firearm detection model into memory...")
    model = YOLO(MODEL_PATH)
    print("[+] Model loaded successfully!")
except ImportError:
    print("[-] Ultralytics is not installed. Please run pip install -r requirements.txt inside your venv.")
    model = None

# Initialize FastAPI App
app = FastAPI(
    title="College Gun Detection System API",
    description="Backend API serving real-time gun detection models.",
    version="1.0.0"
)

# Enable CORS for frontend flexibility
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create folders for uploads and processing
UPLOAD_DIR = "uploads"
PROCESSED_DIR = "processed"
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(PROCESSED_DIR, exist_ok=True)

class FrameData(BaseModel):
    image: str  # Base64 encoded JPEG/PNG image string
    threshold: float = 0.40  # Confidence threshold (default 40%)

@app.get("/api/system-status")
def system_status():
    """Returns system operational metrics."""
    return {
        "status": "online",
        "model_loaded": model is not None,
        "model_name": "YOLOv8n Firearm Detector",
        "engine": "Ultralytics YOLOv8",
        "device": "CPU" if model and model.device.type == 'cpu' else "CUDA/GPU",
        "timestamp": time.time()
    }

@app.post("/api/detect-frame")
async def detect_frame(data: FrameData):
    """Processes a single base64 video frame and returns the annotated frame and threat counts."""
    if model is None:
        raise HTTPException(status_code=500, detail="Surveillance model not loaded.")
    
    try:
        # Decode base64 image
        header, encoded = data.image.split(",", 1) if "," in data.image else ("", data.image)
        image_bytes = base64.b64decode(encoded)
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            raise HTTPException(status_code=400, detail="Invalid image encoding.")
        
        # Run inference
        results = model.predict(source=img, conf=data.threshold, imgsz=320, verbose=False)
        result = results[0]
        
        detections = []
        threat_count = 0
        
        # Bounding box colors
        box_color = (0, 0, 255) # Red for threat
        txt_color = (255, 255, 255) # White
        
        # Loop through detected boxes
        for box in result.boxes:
            x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            label_text = f"GUN {conf:.2%}"
            
            threat_count += 1
            detections.append({
                "box": [x1, y1, x2 - x1, y2 - y1],
                "confidence": conf,
                "class_id": cls_id,
                "label": "Firearm"
            })
            
            # Draw bounding box on frame
            cv2.rectangle(img, (x1, y1), (x2, y2), box_color, 3)
            # Draw text container
            (w, h), _ = cv2.getTextSize(label_text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
            cv2.rectangle(img, (x1, y1 - 25), (x1 + w + 10, y1), box_color, -1)
            cv2.putText(img, label_text, (x1 + 5, y1 - 7), cv2.FONT_HERSHEY_SIMPLEX, 0.6, txt_color, 2, cv2.LINE_AA)
            
        # Re-encode image to base64
        _, buffer = cv2.imencode('.jpg', img, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
        jpg_as_text = base64.b64encode(buffer).decode('utf-8')
        
        return {
            "threat_detected": threat_count > 0,
            "threat_count": threat_count,
            "detections": detections,
            "image": f"data:image/jpeg;base64,{jpg_as_text}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Frame inference error: {str(e)}")

@app.post("/api/detect-image")
async def detect_image(file: UploadFile = File(...), threshold: float = Form(0.40)):
    """Processes an uploaded image file, drawing bounding boxes if a threat is detected."""
    if model is None:
        raise HTTPException(status_code=500, detail="Surveillance model not loaded.")
    
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        img = cv2.imread(file_path)
        if img is None:
            raise HTTPException(status_code=400, detail="Invalid image file uploaded.")
            
        # Run inference
        results = model.predict(source=img, conf=threshold, verbose=False)
        result = results[0]
        
        threat_count = 0
        detections = []
        
        for box in result.boxes:
            x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            label_text = f"WEAPON DETECTED: {conf:.2%}"
            
            threat_count += 1
            detections.append({
                "box": [x1, y1, x2 - x1, y2 - y1],
                "confidence": conf,
                "class_id": cls_id
            })
            
            cv2.rectangle(img, (x1, y1), (x2, y2), (0, 0, 255), 4)
            # Text background
            (w, h), _ = cv2.getTextSize(label_text, cv2.FONT_HERSHEY_SIMPLEX, 0.7, 2)
            cv2.rectangle(img, (x1, y1 - 30), (x1 + w + 10, y1), (0, 0, 255), -1)
            cv2.putText(img, label_text, (x1 + 5, y1 - 8), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2, cv2.LINE_AA)
            
        # Save processed file
        processed_filename = f"detected_{file.filename}"
        processed_path = os.path.join(PROCESSED_DIR, processed_filename)
        cv2.imwrite(processed_path, img)
        
        # Base64 encoding for instant display
        _, buffer_bytes = cv2.imencode('.jpg', img)
        jpg_as_text = base64.b64encode(buffer_bytes).decode('utf-8')
        
        return {
            "threat_detected": threat_count > 0,
            "threat_count": threat_count,
            "detections": detections,
            "processed_image": f"data:image/jpeg;base64,{jpg_as_text}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image upload processing failed: {str(e)}")
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)

@app.post("/api/detect-video")
async def detect_video(file: UploadFile = File(...), threshold: float = Form(0.40)):
    """Processes an uploaded video file frame-by-frame, rendering bounding boxes, and returns the output video."""
    if model is None:
        raise HTTPException(status_code=500, detail="Surveillance model not loaded.")
        
    input_path = os.path.join(UPLOAD_DIR, file.filename)
    output_filename = f"surveillance_{file.filename}"
    output_path = os.path.join(PROCESSED_DIR, output_filename)
    
    try:
        # Save source video
        with open(input_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        cap = cv2.VideoCapture(input_path)
        if not cap.isOpened():
            raise HTTPException(status_code=400, detail="Error reading video file.")
            
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = int(cap.get(cv2.CAP_PROP_FPS))
        if fps <= 0:
            fps = 25
            
        # Define codec and create VideoWriter
        fourcc = cv2.VideoWriter_fourcc(*'mp4v') # Universal mp4
        out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
        
        threats_found = 0
        
        while True:
            ret, frame = cap.read()
            if not ret:
                break
                
            results = model.predict(source=frame, conf=threshold, imgsz=320, verbose=False)
            result = results[0]
            
            for box in result.boxes:
                x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
                conf = float(box.conf[0])
                label_text = f"THREAT: {conf:.2%}"
                
                threats_found += 1
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 3)
                (w, h), _ = cv2.getTextSize(label_text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
                cv2.rectangle(frame, (x1, y1 - 25), (x1 + w + 10, y1), (0, 0, 255), -1)
                cv2.putText(frame, label_text, (x1 + 5, y1 - 7), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2, cv2.LINE_AA)
                
            out.write(frame)
            
        cap.release()
        out.release()
        
        # Verify the file was created and can be returned
        if not os.path.exists(output_path):
            raise HTTPException(status_code=500, detail="Error compiling processed video.")
            
        # We can serve it directly
        return JSONResponse(content={
            "success": True,
            "threats_detected": threats_found > 0,
            "download_url": f"/api/download-video/{output_filename}"
        })
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Video pipeline failed: {str(e)}")
    finally:
        if os.path.exists(input_path):
            os.remove(input_path)

@app.get("/api/download-video/{filename}")
def download_video(filename: str):
    """Retrieves compiled surveillance footage."""
    file_path = os.path.join(PROCESSED_DIR, filename)
    if os.path.exists(file_path):
        return FileResponse(file_path, media_type="video/mp4", filename=filename)
    raise HTTPException(status_code=404, detail="Processed video not found.")

# Serve Frontend static directory
# We check if frontend directory exists or falls back to root
static_dir_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
if os.path.exists(static_dir_path):
    app.mount("/", StaticFiles(directory=static_dir_path, html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    # Automatically launch webapp using uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
