# TrustShield Dataset Acquisition Pipeline

**Document Version:** 1.0.0  
**Author:** TrustShield Data Engineering Team  

---

## 1. Automated Acquisition Architecture

The dataset acquisition pipeline is designed for complete reproducibility, deterministic caching, and zero copyright infringement:

1. **`data/scripts/download_text_datasets.py`**:
   - Downloads the McIntire dataset (`fake_or_real_news.csv`) and LIAR TSV splits (`train.tsv`, `valid.tsv`, `test.tsv`).
   - Computes SHA-256 cryptographic hashes for every downloaded archive to ensure bit-level integrity.
   - Skips re-downloading if verified local copies exist on disk.
   - Saves machine-readable metadata in `data/metadata/text_datasets_metadata.json`.

2. **`data/scripts/download_image_datasets.py`**:
   - Queries the Hugging Face Hub using `huggingface_hub` for the `face-real-vs-fake` benchmark repository.
   - Streams parquet files (`train-00000-of-00001.parquet`, `validation-00000-of-00001.parquet`) using `pyarrow`.
   - Validates image decodability using `PIL.Image`.
   - Extracts balanced 750 authentic and 750 synthetic face images into `data/raw/images/real` and `data/raw/images/fake`.
   - Saves metadata in `data/metadata/image_datasets_metadata.json`.

3. **`data/scripts/prepare_text_dataset.py` & `prepare_image_dataset.py`**:
   - Cleans raw input, normalizes Unicode, strips markup, filters short or malformed texts.
   - Produces stratified 70/15/15 splits with a fixed seed (`random_state=42`).

4. **`data/scripts/validate_text_dataset.py`**:
   - Performs set-theoretic disjointness checks ($Train \cap Val = \emptyset$, $Train \cap Test = \emptyset$, $Val \cap Test = \emptyset$).
   - Verifies absence of null values and logs results to `data/reports/validation_report.json`.

5. **`data/scripts/dataset_report.py`**:
   - Generates summary statistics and publication charts in `data/reports/`.

---

## 2. Running Dataset Acquisition Manually

```bash
# 1. Acquire text datasets
python data/scripts/download_text_datasets.py

# 2. Acquire face image datasets
python data/scripts/download_image_datasets.py

# 3. Clean and generate reproducible splits
python data/scripts/prepare_text_dataset.py
python data/scripts/prepare_image_dataset.py

# 4. Validate leakage prevention
python data/scripts/validate_text_dataset.py

# 5. Generate comprehensive dataset intelligence reports
python data/scripts/dataset_report.py
```
