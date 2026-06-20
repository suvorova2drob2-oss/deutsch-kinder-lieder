"""Быстрая транскрипция аудио (faster-whisper).

Использование:
  python _transcribe_fast.py "Lieder 2/magst-du-gemuese.mp3" _gemuese-lyrics.json
  python _transcribe_fast.py "Lieder 2/magst-du-gemuese.mp3" _out.json small

Модели: tiny (~10–20 с), base (~30–60 с), small (~1–2 мин) на CPU для 2‑мин трека.
Первый запуск дольше — скачивается модель (~50–500 МБ).
"""
import json
import sys
import time
from pathlib import Path
from faster_whisper import WhisperModel

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

path = Path(sys.argv[1])
out = Path(sys.argv[2])
model_name = sys.argv[3] if len(sys.argv) > 3 else "small"
prompt = sys.argv[4] if len(sys.argv) > 4 else (
    "Kinderlied Deutsch. Magst du? Ich mag. Ja."
)

start = time.time()
model = WhisperModel(model_name, device="cpu", compute_type="int8")
segments, _info = model.transcribe(
    str(path),
    language="de",
    initial_prompt=prompt,
    vad_filter=True,
)

data_segments = []
for s in segments:
    row = {"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()}
    data_segments.append(row)
    print(f"{s.start:6.1f}-{s.end:6.1f}  {s.text.strip()}")

data = {
    "text": " ".join(s["text"] for s in data_segments),
    "segments": data_segments,
    "model": f"faster-whisper-{model_name}",
    "seconds": round(time.time() - start, 1),
}
out.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"\nDone in {data['seconds']}s -> {out}")
