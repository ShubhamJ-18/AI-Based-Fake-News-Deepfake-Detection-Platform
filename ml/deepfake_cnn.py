import os
import numpy as np

# OpenCV Check
try:
    import cv2
    OPENCV_AVAILABLE = True
except ImportError:
    OPENCV_AVAILABLE = False
    print("[!] OpenCV (cv2) not found. Simulating computer vision image dimensions.")

# TensorFlow checking
try:
    import tensorflow as tf
    from tensorflow.keras.models import Sequential
    from tensorflow.keras.layers import Conv2D, MaxPooling2D, Flatten, Dense, Dropout
    TENSORFLOW_AVAILABLE = True
except ImportError:
    TENSORFLOW_AVAILABLE = False
    print("[!] TensorFlow not found. Simulating CNN deep learning module.")

def detect_and_crop_faces(image_path):
    if not OPENCV_AVAILABLE:
        print("[*] OpenCV unavailable. Creating preprocessed mock face matrix.")
        return np.random.rand(1, 128, 128, 3)
        
    print(f"[*] Processing image with OpenCV: {image_path}")
    if not os.path.exists(image_path):
        print(f"[!] Warning: Image not found at {image_path}. Generating dummy image data.")
        return np.random.rand(1, 128, 128, 3)

    # 1. Read image with OpenCV
    img = cv2.imread(image_path)
    if img is None:
        print("[!] Error: OpenCV failed to read image. Using dummy matrix.")
        return np.random.rand(1, 128, 128, 3)
        
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # 2. Load OpenCV Haar Cascade classifier
    cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
    face_cascade = cv2.CascadeClassifier(cascade_path)
    
    faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
    print(f"[+] OpenCV face cascade found {len(faces)} faces.")
    
    if len(faces) == 0:
        h, w, _ = img.shape
        crop = img[int(h*0.25):int(h*0.75), int(w*0.25):int(w*0.75)]
    else:
        x, y, w_f, h_f = faces[0]
        crop = img[y:y+h_f, x:x+w_f]
        
    # Resize face image to target neural net dimensions (128x128)
    resized_face = cv2.resize(crop, (128, 128))
    normalized_face = resized_face / 255.0
    input_batch = np.expand_dims(normalized_face, axis=0)
    
    print(f"[+] Output preprocessed face shape: {input_batch.shape}")
    return input_batch

def build_deepfake_cnn(input_shape=(128, 128, 3)):
    if TENSORFLOW_AVAILABLE:
        model = Sequential([
            Conv2D(32, (3, 3), activation='relu', input_shape=input_shape),
            MaxPooling2D((2, 2)),
            Conv2D(64, (3, 3), activation='relu'),
            MaxPooling2D((2, 2)),
            Flatten(),
            Dense(64, activation='relu'),
            Dropout(0.5),
            Dense(1, activation='sigmoid')
        ])
        
        model.compile(
            optimizer='adam',
            loss='binary_crossentropy',
            metrics=['accuracy']
        )
        print("[+] Deepfake CNN Model compiled successfully.")
        return model, True
    else:
        print("[*] TensorFlow simulation wrapper enabled.")
        return None, False

if __name__ == "__main__":
    script_dir = os.path.dirname(os.path.abspath(__file__))
    
    # Run OpenCV pipeline
    face_data = detect_and_crop_faces(os.path.join(script_dir, "mock_face.jpg"))
    
    # Compile CNN
    cnn, has_tf = build_deepfake_cnn()
    
    if has_tf:
        print("[+] Mocking CNN model prediction...")
        prediction = cnn.predict(face_data)
        print(f"[+] Deepfake Probability: {prediction[0][0]*100:.2f}%")
        
        models_dir = os.path.join(script_dir, "models")
        os.makedirs(models_dir, exist_ok=True)
        cnn.save(os.path.join(models_dir, "deepfake_cnn.h5"))
        print("[+] Model exported successfully.")
    else:
        print("[*] Simulated CNN run done. Output shape matches (1, 1).")
