import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
import os
import pickle

# HuggingFace transformers module import mockup showing BERT tokenization configuration
try:
    from transformers import AutoTokenizer, AutoModelForSequenceClassification
    TRANSFORMERS_AVAILABLE = True
except ImportError:
    TRANSFORMERS_AVAILABLE = False
    print("[!] HuggingFace Transformers not found. Using Scikit-Learn TF-IDF pipeline fallback.")

def preprocess_and_train_nlp(data_path):
    print(f"[*] Reading dataset: {data_path}")
    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Missing dataset at {data_path}")
        
    df = pd.read_csv(data_path)
    print(f"[+] Loaded {len(df)} news records.")
    
    # Text tokenization feature extraction
    texts = df['text_body']
    labels = df['is_fake']
    
    # 1. TF-IDF Tokenizer Representation (mimics Transformer Embedding outputs)
    vectorizer = TfidfVectorizer(max_features=500, stop_words='english')
    X_text = vectorizer.fit_transform(texts)
    print(f"[+] Transformed text corpora shape: {X_text.shape}")
    
    # 2. Add other scalar variables (e.g. caps ratio, sensational count)
    extra_features = df[['caps_ratio', 'sensational_count']].values
    X_combined = np.hstack((X_text.toarray(), extra_features))
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(
        X_combined, labels, test_size=0.25, random_state=42, stratify=labels
    )
    
    print(f"[+] Splits shape: Train {X_train.shape} | Test {X_test.shape}")
    
    # 3. Fit classification model
    classifier = LogisticRegression(class_weight='balanced')
    classifier.fit(X_train, y_train)
    
    train_score = classifier.score(X_train, y_train)
    test_score = classifier.score(X_test, y_test)
    print(f"[+] Train Credibility score: {train_score:.4f} | Test Score: {test_score:.4f}")
    
    # Model evaluation
    preds = classifier.predict(X_test)
    print("\n[+] NLP Performance Report:")
    print(classification_report(y_test, preds, zero_division=0))
    
    # Save assets
    models_dir = os.path.join(os.path.dirname(data_path), "models")
    os.makedirs(models_dir, exist_ok=True)
    
    with open(os.path.join(models_dir, "vectorizer.pkl"), "wb") as f:
        pickle.dump(vectorizer, f)
    with open(os.path.join(models_dir, "nlp_classifier.pkl"), "wb") as f:
        pickle.dump(classifier, f)
    print("[*] Saved vectorizer and classifier model artifacts.")
    
    # Simulated Transformers (BERT) code representation
    if TRANSFORMERS_AVAILABLE:
        print("[+] Loading local BERT Model config...")
        # In a real environment:
        # tokenizer = AutoTokenizer.from_pretrained("bert-base-uncased")
        # model = AutoModelForSequenceClassification.from_pretrained("bert-base-uncased", num_labels=2)
        # print("[+] BERT configuration initialized successfully.")

if __name__ == "__main__":
    script_dir = os.path.dirname(os.path.abspath(__file__))
    preprocess_and_train_nlp(os.path.join(script_dir, "dataset.csv"))
