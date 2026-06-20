import whisper
import json
from pathlib import Path

audio = r"c:\Users\a9191\Desktop\deutsch\Kinder\Lieder\Lieder 2\magst-du-gemuese.mp3"
model = whisper.load_model("base")

prompt = (
    "Magst du Gemuese? Ja ich mag Gemuese. Magst du Zwiebeln? Ich mag Zwiebeln. "
    "Magst du Karotten? Ich mag Karotten. Magst du Erbsen? Ich mag Erbsen. "
    "Magst du Gurken? Ich mag Gurken. Magst du Tomaten? Ich mag Tomaten. "
    "Magst du Salat? Ich mag Salat. Magst du Paprika? Ich mag Paprika. "
    "Magst du Brokkoli? Ich mag Brokkoli. Kinderlied Deutsch."
)

chunks = [(0, 25), (25, 50), (50, 75), (75, 100), (100, 125)]
all_segments = []

for start, end in chunks:
    result = model.transcribe(
        audio,
        language="de",
        condition_on_previous_text=False,
        initial_prompt=prompt,
        clip_timestamps=f"{start},{end}",
    )
    for s in result["segments"]:
        all_segments.append(
            {
                "start": round(s["start"], 2),
                "end": round(s["end"], 2),
                "text": s["text"].strip(),
            }
        )

out = Path(r"c:\Users\a9191\Desktop\deutsch\Kinder\Lieder\_gemuese-lyrics.json")
data = {
    "text": " ".join(s["text"] for s in all_segments),
    "segments": all_segments,
}
out.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
print("done", len(all_segments), "segments")
