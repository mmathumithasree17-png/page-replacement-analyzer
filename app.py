from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)


def fifo(pages, num_frames):
    frames = []
    steps = []
    page_faults = 0
    page_hits = 0
    queue = []

    for page in pages:
        hit = page in frames
        fault = not hit

        if fault:
            page_faults += 1
            if len(frames) < num_frames:
                frames.append(page)
                queue.append(page)
            else:
                old = queue.pop(0)
                frames[frames.index(old)] = page
                queue.append(page)
        else:
            page_hits += 1

        steps.append({
            "page": page,
            "frames": frames[:],
            "hit": hit,
            "fault": fault
        })

    total = page_faults + page_hits
    return {
        "algorithm": "FIFO",
        "steps": steps,
        "page_faults": page_faults,
        "page_hits": page_hits,
        "hit_ratio": round(page_hits / total, 4) if total > 0 else 0,
        "fault_ratio": round(page_faults / total, 4) if total > 0 else 0
    }


def lru(pages, num_frames):
    frames = []
    steps = []
    page_faults = 0
    page_hits = 0
    recent = []

    for page in pages:
        hit = page in frames
        fault = not hit

        if fault:
            page_faults += 1
            if len(frames) < num_frames:
                frames.append(page)
            else:
                lru_page = recent[0]
                frames[frames.index(lru_page)] = page
                recent.remove(lru_page)
        else:
            page_hits += 1
            recent.remove(page)

        recent.append(page)

        steps.append({
            "page": page,
            "frames": frames[:],
            "hit": hit,
            "fault": fault
        })

    total = page_faults + page_hits
    return {
        "algorithm": "LRU",
        "steps": steps,
        "page_faults": page_faults,
        "page_hits": page_hits,
        "hit_ratio": round(page_hits / total, 4) if total > 0 else 0,
        "fault_ratio": round(page_faults / total, 4) if total > 0 else 0
    }


def optimal(pages, num_frames):
    frames = []
    steps = []
    page_faults = 0
    page_hits = 0

    for i, page in enumerate(pages):
        hit = page in frames
        fault = not hit

        if fault:
            page_faults += 1
            if len(frames) < num_frames:
                frames.append(page)
            else:
                future = pages[i + 1:]
                farthest = -1
                replace = frames[0]
                for f in frames:
                    if f not in future:
                        replace = f
                        break
                    idx = future.index(f)
                    if idx > farthest:
                        farthest = idx
                        replace = f
                frames[frames.index(replace)] = page
        else:
            page_hits += 1

        steps.append({
            "page": page,
            "frames": frames[:],
            "hit": hit,
            "fault": fault
        })

    total = page_faults + page_hits
    return {
        "algorithm": "Optimal",
        "steps": steps,
        "page_faults": page_faults,
        "page_hits": page_hits,
        "hit_ratio": round(page_hits / total, 4) if total > 0 else 0,
        "fault_ratio": round(page_faults / total, 4) if total > 0 else 0
    }


@app.route("/simulate", methods=["POST"])
def simulate():
    data = request.get_json()
    pages = data.get("pages", [])
    num_frames = data.get("num_frames", 3)

    if not pages or num_frames < 1:
        return jsonify({"error": "Invalid input"}), 400

    results = {
        "fifo": fifo(pages, num_frames),
        "lru": lru(pages, num_frames),
        "optimal": optimal(pages, num_frames)
    }

    # Determine best algorithm
    min_faults = min(r["page_faults"] for r in results.values())
    best = [k for k, v in results.items() if v["page_faults"] == min_faults]
    results["best"] = best

    return jsonify(results)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
