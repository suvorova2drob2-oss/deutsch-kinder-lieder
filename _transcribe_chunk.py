import json
import sys
import time
from pathlib import Path
from faster_whisper import WhisperModel

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

audio = Path(r"c:\Users\a9191\Desktop\deutsch\Kinder\Lieder\Lieder 2\vergiss-nicht.mp3")
out = Path(r"c:\Users\a9191\Desktop\deutsch\Kinder\Lieder\_vergiss-lyrics.json")

prompt = (
    "Vergiss nicht. Vergiss nicht vergiss nicht. Nimm deinen Mantel. "
    "Nimm deine Mütze. Nimm deinen Rucksack. Nimm deine Schuhe. "
    "Nimm deine Handschuhe. Kinderlied Deutsch."
)

start = time.time()
model = WhisperModel("small", device="cpu", compute_type="int8")

chunks = [(0, 15), (15, 30), (30, 45), (45, 60), (60, 76)]
all_segments = []

for c_start, c_end in chunks:
    segments, _ = model.transcribe(
        str(audio),
        language="de",
        initial_prompt=prompt,
        vad_filter=True,
        clip_timestamps=[c_start * 100, c_end * 100],
    )
    for s in segments:
        if s.end <= c_start or s.start >= c_end:
            continue
        text = s.text.strip()
        if not text:
            continue
        row = {"start": round(s.start, 2), "end": round(s.end, 2), "text": text}
        all_segments.append(row)
        print(f"{s.start:6.1f}-{s.end:6.1f}  {text}")

data = {
    "text": " ".join(s["text"] for s in all_segments),
    "segments": all_segments,
    "model": "faster-whisper-small-chunked",
    "seconds": round(time.time() - start, 1),
}
out.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"\nDone in {data['seconds']}s")
