# 📦 Page Replacement Algorithm Analyzer

A full-stack web application that simulates and compares **FIFO**, **LRU**, and **Optimal** page replacement algorithms used in Operating Systems.

---

## 🗂 Project Structure

```
page-replacement-analyzer/
├── frontend/
│   ├── index.html      # Main HTML page
│   ├── style.css       # Styling (industrial retro-tech theme)
│   └── script.js       # Algorithm logic + rendering
└── backend/
    ├── app.py          # Flask REST API
    └── requirements.txt
```

---

## 🚀 Quick Start (Frontend Only — Recommended)

The frontend works **completely standalone** — no backend needed.

1. Open `frontend/index.html` in any browser.
2. Enter number of frames, reference string length, and the reference string.
3. Click **▶ RUN SIMULATION**.

---

## 🖥 Running with the Backend

The frontend automatically uses the Flask backend if it's running.

### 1. Install Python dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 2. Start the server

```bash
python app.py
```

Server starts at `http://localhost:5000`

### 3. Open the frontend

Open `frontend/index.html` in your browser.  
The JS will detect the backend and use it automatically; otherwise it falls back to its own JS implementation.

---

## 🔧 Features

| Feature | Details |
|---|---|
| **Algorithms** | FIFO, LRU, Optimal Page Replacement |
| **Step-by-step table** | Each page reference shows frame state, hit/fault |
| **Color coding** | Green = HIT, Red = FAULT |
| **Summary table** | Faults, Hits, Hit Ratio, Fault Ratio, Rank |
| **Bar chart** | Visual comparison of faults vs hits per algorithm |
| **Best algorithm** | Automatically highlighted |
| **Random generator** | Generate random reference strings |
| **Reset** | One-click reset |
| **Responsive** | Works on mobile and desktop |

---

## 📊 API Endpoints (Backend)

### `POST /simulate`

**Request:**
```json
{
  "pages": [7, 0, 1, 2, 0, 3, 0, 4],
  "num_frames": 3
}
```

**Response:**
```json
{
  "fifo":    { "algorithm": "FIFO", "steps": [...], "page_faults": 6, "page_hits": 2, "hit_ratio": 0.25, "fault_ratio": 0.75 },
  "lru":     { ... },
  "optimal": { ... },
  "best":    ["optimal"]
}
```

### `GET /health`

Returns `{ "status": "ok" }` if server is running.

---

## 🎨 Design

- **Font**: Share Tech Mono + Barlow Condensed  
- **Theme**: Industrial retro-tech / terminal aesthetic  
- **Dark mode** with cyan, amber, and green accents  
- Scanline overlay and noise texture for atmosphere

---

## 💡 Usage Tips

- Reference string: space-separated page numbers, e.g. `7 0 1 2 0 3 0 4`
- Page numbers can be 0–99
- Max 50 pages in the reference string
- Frames: 1–10 recommended

---

*Built for OS Lab — Memory Management Simulation*
