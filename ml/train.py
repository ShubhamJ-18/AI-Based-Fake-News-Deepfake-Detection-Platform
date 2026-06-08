import os
from fakenews.fakenews.ml.text_classification import preprocess_and_train_nlp
from fakenews.fakenews.ml.deepfake_cnn import build_deepfake_cnn, detect_and_crop_faces

def run_ml_pipeline():
    print("==============================================")
    # 1. NLP Training
    script_dir = os.path.dirname(os.path.abspath(__file__))
    dataset_path = os.path.join(script_dir, "dataset.csv")
    preprocess_and_train_nlp(dataset_path)
    
    # 2. Deepfake CNN Initialization
    print("\n==============================================")
    print("[*] Setting up Deepfake CNN Architecture")
    print("==============================================")
    cnn, has_tf = build_deepfake_cnn()
    if has_tf:
        print("[+] TensorFlow CNN Model initialized for visual verification.")
    else:
        print("[*] Simulated CNN initialized.")
        
    print("\n[+] Full Machine Learning Pipeline Training Completed Successfully!")

if __name__ == "__main__":
    run_ml_pipeline()
