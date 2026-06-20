import whisper
import sys
import json

path = sys.argv[1]
out = sys.argv[2]
model_name = sys.argv[3] if len(sys.argv) > 3 else "base"
model = whisper.load_model(model_name)
result = model.transcribe(
    path,
    language="de",
    condition_on_previous_text=False,
    initial_prompt=(
        "Magst du Gemuese? Ja ich mag Gemuese. Karotte Tomate Gurke Salat. "
        "Kinderlied Deutsch."
    ),
)
data = {
    "text": result["text"].strip(),
    "segments": [
        {"start": s["start"], "end": s["end"], "text": s["text"].strip()}
        for s in result["segments"]
    ],
}
with open(out, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
print(data["text"])
