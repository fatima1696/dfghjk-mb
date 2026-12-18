import argparse
import asyncio
import difflib
import json
import re
import subprocess
import wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 44100


def fmt_srt_time(seconds: float) -> str:
    ms = int(round(max(0.0, seconds) * 1000))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def norm_tok(s: str) -> str:
    return re.sub(r"[^a-z0-9áéíóúüñ%]+", "", s.lower())


def get_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


async def synth_edge_tts(text: str, voice: str, rate: str, pitch: str, out_mp3: Path) -> bool:
    try:
        import edge_tts
        comm = edge_tts.Communicate(text, voice=voice, rate=rate, pitch=pitch)
        await comm.save(str(out_mp3))
        return out_mp3.exists() and out_mp3.stat().st_size > 1500
    except Exception as exc:
        print(f"[tts] edge-tts failed ({exc}), trying fallback...")
        return False


def synth_fallback_tts(text: str, lang: str, out_mp3: Path):
    try:
        from gtts import gTTS
        gTTS(text=text, lang=lang).save(str(out_mp3))
        if out_mp3.exists() and out_mp3.stat().st_size > 800:
            return
    except Exception:
        pass
    wav_tmp = out_mp3.with_suffix(".espeak.wav")
    subprocess.run(["espeak-ng", "-v", lang, "-w", str(wav_tmp), text], check=True)
    subprocess.run(["ffmpeg", "-y", "-i", str(wav_tmp), "-b:a", "192k", str(out_mp3)], check=True)
    wav_tmp.unlink(missing_ok=True)


def trim_and_to_wav(src_mp3: Path, dst_wav: Path):
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(src_mp3),
            "-af", "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.14:stop_threshold=-45dB",
            "-ar", str(SR), "-ac", "2",
            str(dst_wav),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def write_wav(path: Path, stereo: np.ndarray):
    stereo = np.clip(stereo, -0.98, 0.98)
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def to_stereo(m: np.ndarray) -> np.ndarray:
    return np.stack([m, m], axis=1)


def synth_sfx_stems(sfx_dir: Path, total_dur: float):
    sfx_dir.mkdir(parents=True, exist_ok=True)

    # 1. Moody dark room tension bed
    n = int((total_dur + 0.6) * SR)
    t = np.linspace(0, total_dur + 0.6, n, endpoint=False)
    bed = (
        0.16 * np.sin(2 * np.pi * 98.0 * t) * (0.72 + 0.28 * np.sin(2 * np.pi * 0.07 * t))
        + 0.10 * np.sin(2 * np.pi * 146.83 * t) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t + 0.9))
        + 0.05 * np.sin(2 * np.pi * 196.0 * t)
    )
    fade_in = np.minimum(1.0, t / 0.8)
    fade_out = np.minimum(1.0, np.maximum(0.0, (total_dur + 0.6 - t) / 1.4))
    write_wav(sfx_dir / "ambient_bed.wav", to_stereo(bed * fade_in * fade_out * 0.42))

    # 2. Spotlight subtle swell
    dur = 0.48
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    sw = np.sin(2 * np.pi * (140 + 80 * t) * t) * np.sin(np.pi * t / dur) * 0.36
    write_wav(sfx_dir / "spotlight_hum.wav", to_stereo(sw))

    # 3. Crisp gold ding (for ? badge & insight beats)
    dur = 0.65
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    ding = (0.55 * np.sin(2 * np.pi * 1046.5 * t) + 0.30 * np.sin(2 * np.pi * 1567.98 * t)) * np.exp(-6.5 * t) * 0.48
    write_wav(sfx_dir / "gold_ding.wav", to_stereo(ding))

    # 4. Crisp UI pop bubble
    dur = 0.16
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    pop = np.sin(2 * np.pi * (280 + 950 * np.exp(-26 * t)) * t) * np.exp(-24 * t) * 0.65
    write_wav(sfx_dir / "pop_bubble.wav", to_stereo(pop))

    # 5. Chessboard wipe slide
    dur = 0.36
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    rng = np.random.default_rng(11)
    sl = (rng.normal(0, 0.25, len(t)) + 0.3 * np.sin(2 * np.pi * (180 + 420 * t) * t)) * np.sin(np.pi * t / dur) ** 1.3 * 0.65
    write_wav(sfx_dir / "chess_slide.wav", to_stereo(sl))

    # 6. Courtroom wooden gavel strike
    dur = 0.30
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    rng = np.random.default_rng(22)
    gavel = np.sin(2 * np.pi * (240 * np.exp(-24 * t) + 95) * t) * np.exp(-22 * t) * 0.92
    gavel += rng.normal(0, 0.35, len(t)) * np.exp(-55 * t)
    write_wav(sfx_dir / "gavel_hit.wav", to_stereo(gavel))

    # 7. Low cinematic whoosh
    dur = 0.45
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    rng = np.random.default_rng(33)
    wh = (0.32 * np.sin(2 * np.pi * (120 + 260 * t) * t) + rng.normal(0, 0.22, len(t))) * np.sin(np.pi * t / dur) * 0.62
    write_wav(sfx_dir / "low_whoosh.wav", to_stereo(wh))

    # 8. Shattered glass crack
    dur = 0.38
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    rng = np.random.default_rng(44)
    gl = rng.normal(0, 0.52, len(t)) * np.exp(-16 * t) + 0.35 * np.sin(2 * np.pi * 2400 * t) * np.exp(-28 * t)
    write_wav(sfx_dir / "glass_crack.wav", to_stereo(gl * 0.72))

    # 9. Heavy rubber stamp slam
    dur = 0.28
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    rng = np.random.default_rng(55)
    st = np.sin(2 * np.pi * (160 * np.exp(-22 * t) + 55) * t) * np.exp(-18 * t) * 0.94 + rng.normal(0, 0.28, len(t)) * np.exp(-48 * t)
    write_wav(sfx_dir / "stamp_slam.wav", to_stereo(st))

    # 10. Two crisp clock ticks (1 -> 2 pause)
    dur = 2.1
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    ticks = np.zeros_like(t)
    for tick_t in [0.45, 1.45]:
        dt = t - tick_t
        m = (dt >= 0) & (dt < 0.08)
        ticks[m] += np.sin(2 * np.pi * 1650 * dt[m]) * np.exp(-65 * dt[m]) * 0.72
    write_wav(sfx_dir / "clock_ticks.wav", to_stereo(ticks))

    # 11. Deep sub-bass drop (for the killer question & closing line)
    dur = 0.95
    t = np.linspace(0, dur, int(dur * SR), endpoint=False)
    sub = np.sin(2 * np.pi * (105 * np.exp(-3.2 * t) + 38) * t) * np.exp(-3.0 * t) * 0.85
    write_wav(sfx_dir / "sub_drop.wav", to_stereo(sub))


def align_words(whisper_words, script_text: str, clip_offset: float, clip_dur: float):
    ref_tokens = script_text.strip().split()
    if not ref_tokens:
        return []
    if not whisper_words:
        step = clip_dur / len(ref_tokens)
        return [
            {"text": tok, "start": round(clip_offset + k * step, 3), "end": round(clip_offset + (k + 1) * step, 3)}
            for k, tok in enumerate(ref_tokens)
        ]

    w_norm = [norm_tok(w["text"]) for w in whisper_words]
    r_norm = [norm_tok(t) for t in ref_tokens]
    sm = difflib.SequenceMatcher(None, r_norm, w_norm, autojunk=False)
    aligned = []
    for _, i1, i2, j1, j2 in sm.get_opcodes():
        r_slice = ref_tokens[i1:i2]
        w_slice = whisper_words[j1:j2]
        if not r_slice:
            continue
        if w_slice:
            t_start = clip_offset + w_slice[0]["start"]
            t_end = clip_offset + w_slice[-1]["end"]
        else:
            prev_end = aligned[-1]["end"] if aligned else clip_offset
            t_start = prev_end
            t_end = min(clip_offset + clip_dur, prev_end + 0.20 * len(r_slice))
        span = max(0.08 * len(r_slice), t_end - t_start)
        step = span / len(r_slice)
        for k, tok in enumerate(r_slice):
            aligned.append({
                "text": tok,
                "start": round(t_start + k * step, 3),
                "end": round(t_start + (k + 1) * step, 3),
            })
    return aligned


def build_phrases(words):
    phrases, buf = [], []
    for w in words:
        buf.append(w)
        joined = " ".join(x["text"] for x in buf)
        ends_punct = w["text"][-1:] in '.,!?;:—"'
        if len(buf) >= 4 or len(joined) >= 24 or ends_punct:
            phrases.append({"start": buf[0]["start"], "end": buf[-1]["end"], "text": joined, "words": buf})
            buf = []
    if buf:
        phrases.append({"start": buf[0]["start"], "end": buf[-1]["end"], "text": " ".join(x["text"] for x in buf), "words": buf})
    for i, p in enumerate(phrases):
        nxt = phrases[i + 1] if i + 1 < len(phrases) else None
        p["displayEnd"] = round(nxt["start"] - 0.03, 3) if (nxt and nxt["start"] - p["end"] < 0.50) else round(p["end"] + 0.16, 3)
    return phrases


async def main_async(lang: str, whisper_model_name: str):
    cfg = json.loads((ROOT / "config" / "shots.json").read_text(encoding="utf-8"))
    fps = int(cfg["meta"]["fps"])
    pad_sec = float(cfg["meta"].get("padSeconds", 0.22))
    end_pad = float(cfg["meta"].get("endPadSeconds", 0.85))
    lang_cfg = cfg["languages"][lang]
    voice = lang_cfg["voice"]
    shots_cfg = lang_cfg["shots"]

    out_dir = ROOT / "output"
    clips_dir = out_dir / f"clips_{lang}"
    sfx_dir = out_dir / f"sfx_{lang}"
    clips_dir.mkdir(parents=True, exist_ok=True)

    from faster_whisper import WhisperModel
    w_model = WhisperModel(whisper_model_name, device="cpu", compute_type="int8")

    timeline_shots = []
    all_words = []
    srt_entries = []
    cur_t = 0.0

    for idx, sh in enumerate(shots_cfg):
        mp3_path = clips_dir / f"shot_{idx:02d}.mp3"
        wav_path = clips_dir / f"shot_{idx:02d}.wav"

        ok = await synth_edge_tts(sh["narration"], voice, sh.get("rate", "+0%"), sh.get("pitch", "+0Hz"), mp3_path)
        if not ok:
            synth_fallback_tts(sh["narration"], lang, mp3_path)
        trim_and_to_wav(mp3_path, wav_path)

        clip_dur = get_duration(wav_path)
        # Give shot_09_wait_two an extra pause breath for the 1 -> 2 beat
        extra = 0.45 if sh["scene"] == "wait_two_seconds" else 0.0
        pad = end_pad if idx == len(shots_cfg) - 1 else (pad_sec + extra)
        shot_dur = clip_dur + pad

        start_f = int(round(cur_t * fps))
        end_f = int(round((cur_t + shot_dur) * fps))
        if end_f <= start_f:
            end_f = start_f + fps
        exact_start_t = start_f / fps
        exact_end_t = end_f / fps

        segs, _ = w_model.transcribe(str(wav_path), language=lang, word_timestamps=True, vad_filter=False)
        raw_w = []
        for s in segs:
            for w in (s.words or []):
                txt = (w.word or "").strip()
                if txt:
                    raw_w.append({"text": txt, "start": float(w.start), "end": float(w.end)})
        aligned_w = align_words(raw_w, sh["narration"], exact_start_t + 0.04, clip_dur)
        all_words.extend(aligned_w)
        srt_entries.append((idx + 1, exact_start_t + 0.04, exact_start_t + 0.04 + clip_dur, sh["narration"]))

        timeline_shots.append({
            "index": idx,
            "id": sh["id"],
            "scene": sh["scene"],
            "camera": sh.get("camera", {"move": "static", "zoomStart": 1.0, "zoomEnd": 1.04}),
            "sfx": sh.get("sfx", "low_whoosh"),
            "wav": str(wav_path.relative_to(ROOT)),
            "start_sec": round(exact_start_t, 4),
            "end_sec": round(exact_end_t, 4),
            "duration_sec": round(exact_end_t - exact_start_t, 4),
            "start_frame": start_f,
            "end_frame": end_f,
            "frame_count": end_f - start_f,
        })
        print(f"[audio] Shot {idx + 1:02d} ({sh['scene']:20s}): {exact_start_t:5.2f}s -> {exact_end_t:5.2f}s ({end_f - start_f} frames)")
        cur_t = exact_end_t

    total_frames = timeline_shots[-1]["end_frame"]
    total_dur = total_frames / fps

    synth_sfx_stems(sfx_dir, total_dur)
    master_wav = out_dir / f"master_audio_{lang}.wav"

    inputs = ["-y", "-i", str(sfx_dir / "ambient_bed.wav")]
    filters = ["[0:a]aresample=44100,aformat=channel_layouts=stereo,volume=-26dB[bed]"]
    labels = ["[bed]"]
    inp_idx = 1

    for sh in timeline_shots:
        ms = int(round((sh["start_sec"] + 0.04) * 1000))
        inputs.extend(["-i", str(ROOT / sh["wav"])])
        filters.append(f"[{inp_idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume=1.0,adelay={ms}|{ms}[vo{sh['index']}]")
        labels.append(f"[vo{sh['index']}]")
        inp_idx += 1

        sfx_file = sfx_dir / f"{sh['sfx']}.wav"
        if sfx_file.exists():
            sfx_ms = max(20, int(round((sh["start_sec"] + 0.06) * 1000)))
            inputs.extend(["-i", str(sfx_file)])
            filters.append(f"[{inp_idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume=-14dB,adelay={sfx_ms}|{sfx_ms}[sf{sh['index']}]")
            labels.append(f"[sf{sh['index']}]")
            inp_idx += 1

    filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:duration=first:normalize=0,alimiter=limit=0.95[outa]")
    subprocess.run(
        [
            "ffmpeg", *inputs,
            "-filter_complex", ";".join(filters),
            "-map", "[outa]",
            "-t", f"{total_dur:.4f}",
            "-ar", str(SR), "-ac", "2",
            str(master_wav),
        ],
        check=True,
    )

    phrases = build_phrases(all_words)
    timeline_payload = {
        "meta": {
            "language": lang,
            "fps": fps,
            "total_frames": total_frames,
            "duration": round(total_dur, 4),
        },
        "keyWords": lang_cfg["keyWords"],
        "ui": lang_cfg["ui"],
        "shots": timeline_shots,
        "phrases": phrases,
    }
    tl_path = out_dir / f"timeline_{lang}.json"
    tl_path.write_text(json.dumps(timeline_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    srt_lines = [f"{num}\n{fmt_srt_time(st)} --> {fmt_srt_time(en)}\n{txt}\n" for num, st, en, txt in srt_entries]
    (out_dir / f"captions_{lang}.srt").write_text("\n".join(srt_lines), encoding="utf-8")
    print(f"[audio] Built {lang}: {total_dur:.2f}s / {total_frames} frames -> {master_wav}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", choices=["en", "es"], required=True)
    ap.add_argument("--model", default="base")
    args = ap.parse_args()
    asyncio.run(main_async(args.lang, args.model))
