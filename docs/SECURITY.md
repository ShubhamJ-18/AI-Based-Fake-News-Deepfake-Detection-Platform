# TrustShield Security & Data Protection Specifications

**Document Version:** 1.0.0  
**Domain:** Security Architecture, Input Validation, and Privacy  

---

## 1. Security Architecture Principles

TrustShield adheres to standard cybersecurity and secure engineering best practices:

```mermaid
graph TD
    Request["Incoming Client Request"] --> RateLimit["Rate Limiting & DoS Protection"]
    RateLimit --> MIME["Strict MIME Type & Extension Check"]
    MIME --> Size["File Size Limiter (< 10 MB)"]
    Size --> Magic["Binary Decodability Verification (PIL)"]
    Magic --> Memory["In-Memory Buffer Processing (Zero Disk Leaks)"]
    Memory --> DB["Parameterized SQL Queries (SQLi Prevention)"]
```

---

## 2. Implemented Security Controls

### 2.1 File Upload Security
- **MIME Type Validation:** Only `image/jpeg`, `image/png`, and `image/webp` are permitted.
- **Size Enforcement:** Multer rejects file payloads exceeding 10 MB with HTTP 413.
- **Memory Storage:** Uploaded files are handled strictly as in-memory buffers (`multer.memoryStorage()`) and forwarded directly to the ML engine without temporary disk persistence.
- **Binary Decoding Validation:** The ML microservice validates the image header using `PIL.Image.open()`. Malformed or manipulated polyglot files are rejected with HTTP 400.

### 2.2 SQL Injection Prevention
- All database interactions in `backend/database.js` utilize parameterized SQL queries (`?` place-holders) via `sqlite3`. No dynamic string concatenation is allowed.

### 2.3 Cross-Origin Resource Sharing (CORS)
- Express explicitly controls allowed HTTP methods (`GET`, `POST`, `DELETE`, `OPTIONS`) and sanitized headers.

### 2.4 Sensitive Data Protection
- No hardcoded API keys, passwords, or cloud credentials exist in the codebase.
- `.env.example` documents all required parameters.
- User-submitted images and news articles are never retained for external training or sold to third-party brokers.
