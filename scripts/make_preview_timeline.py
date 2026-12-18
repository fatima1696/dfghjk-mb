import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", choices=["en", "es"], default="en")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    cfg = json.loads((ROOT / "config" / "shots.json").read_text(encoding="utf-8"))
    fps = int(cfg["meta"]["fps"])
    lang_cfg = cfg["languages"][args.lang]

    shots = []
    phrases = []
    cur_f = 0
    for idx, sh in enumerate(lang_cfg["shots"]):
        fc = 90  # 3.0s each for preview stills
        st = cur_f / fps
        en = (cur_f + fc) / fps
        shots.append({
            "index": idx,
            "id": sh["id"],
            "scene": sh["scene"],
            "camera": sh.get("camera", {"move": "static", "zoomStart": 1.0, "zoomEnd": 1.05}),
            "start_sec": st,
            "end_sec": en,
            "duration_sec": fc / fps,
            "start_frame": cur_f,
            "end_frame": cur_f + fc,
            "frame_count": fc,
        })
        toks = sh["narration"].split()[:4]
        phrases.append({
            "start": st,
            "end": en,
            "displayEnd": en,
            "text": " ".join(toks),
            "words": [
                {"text": w, "start": st + i * 0.55, "end": st + (i + 1) * 0.55}
                for i, w in enumerate(toks)
            ],
        })
        cur_f += fc

    payload = {
        "meta": {"language": args.lang, "fps": fps, "total_frames": cur_f, "duration": cur_f / fps},
        "keyWords": lang_cfg["keyWords"],
        "ui": lang_cfg["ui"],
        "shots": shots,
        "phrases": phrases,
    }
    out_p = Path(args.out)
    out_p.parent.mkdir(parents=True, exist_ok=True)
    out_p.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[preview-tl] Wrote instant preview timeline -> {out_p}")


if __name__ == "__main__":
    main()
