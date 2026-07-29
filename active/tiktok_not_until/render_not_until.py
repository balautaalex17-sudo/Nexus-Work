from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import math
import os
import shutil
import subprocess
import urllib.error
import urllib.request
import wave
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont


PROJECT = Path(r"C:\Users\cycla\Documents\Bussines\projects\nexus-work")
WORK_DIR = PROJECT / "active" / "tiktok_not_until"
OUTPUT_DIR = Path(r"C:\Users\cycla\Downloads\nexus_tiktok_not_until")
FRAMES_DIR = WORK_DIR / "frames"
AUDIO_DIR = WORK_DIR / "audio"
MIX_PATH = WORK_DIR / "mix.wav"
MASTER_PATH = OUTPUT_DIR / "nexas_not_until_tiktok.mp4"
LOGO_PATH = PROJECT / "public" / "logo-emblem-transparent.png"

W = 1080
H = 1920
FPS = 30
DURATION = 9.6
FRAME_COUNT = round(DURATION * FPS)
LAST_FRAME_TIME = (FRAME_COUNT - 1) / FPS
AXIS = W // 2

# The timeline is intentionally explicit so the template can be reused for other grammar items.
TIMELINE = {
    "hook_end": 0.72,
    "question_end": 1.48,
    "answer_end": 4.45,
    "reveal_end": 5.30,
    "explanation_end": 8.10,
    "loop_start": 8.86,
}

# TikTok top navigation and bottom caption controls occupy these bands.
TT_TOP_UI_SAFE_Y = 160
TT_BOTTOM_UI_RISK_Y = 1500
LOGO_TOP = 210
LOGO_SIZE = 86
LOGO_RULE_Y = 330
HOOK_Y = 510
QUESTION_LINE_1_Y = 575
QUESTION_LINE_2_Y = 695
PROMPT_Y = 805
OPTION_RULE_Y = (875, 1035, 1195, 1355)
OPTION_CENTER_Y = (955, 1115, 1275)
COUNTDOWN_Y = 1430
EXPLAIN_Y = 610
TRANSFER_Y = 1040
FORMULA_Y = 1375
CLOSE_Y = 820
WORDMARK_Y = 1035
CONTENT_LEFT = 120
CONTENT_RIGHT = W - CONTENT_LEFT

FONT_SERIF = Path(r"C:\Windows\Fonts\BASKVILL.TTF")
FONT_SERIF_BOLD = Path(r"C:\Windows\Fonts\georgiab.ttf")
FONT_SANS = Path(r"C:\Windows\Fonts\segoeui.ttf")
FONT_SANS_BOLD = Path(r"C:\Windows\Fonts\seguisb.ttf")

CANVAS = (247, 247, 243)
INK = (17, 35, 29)
GREEN = (25, 76, 59)
GREEN_MUTED = (91, 117, 105)
MUTED = (143, 153, 147)
LINE = (183, 192, 186)
ORANGE = (198, 98, 29)
RED = (178, 75, 50)


CONTENT = {
    "hook": "C1 English — choose before the timer ends",
    "question_line_1": "Not until I reached the final page",
    "question_line_2": "___ what the author was implying.",
    "options": (("A", "I understood"), ("B", "did I understand"), ("C", "had I understood")),
    "correct_letter": "B",
    "correct_text": "did I understand",
    "explanation": "When ‘not until’ begins the sentence, the auxiliary comes before the subject.",
    "formula": "Not until…  →  did I understand",
    "closing": "Save this for Cambridge Use of English.",
    "wordmark": "NEXAS WORK",
}


def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(path), size=size)


F = {
    "hook": font(FONT_SERIF, 67),
    "question": font(FONT_SERIF, 58),
    "question_bold": font(FONT_SERIF_BOLD, 58),
    "option_letter": font(FONT_SANS_BOLD, 33),
    "option": font(FONT_SERIF, 53),
    "countdown": font(FONT_SANS_BOLD, 39),
    "prompt": font(FONT_SANS, 31),
    "explanation": font(FONT_SERIF, 53),
    "explanation_bold": font(FONT_SERIF_BOLD, 53),
    "formula": font(FONT_SANS_BOLD, 43),
    "close": font(FONT_SERIF, 58),
    "wordmark": font(FONT_SANS_BOLD, 24),
    "micro": font(FONT_SANS, 25),
}


@dataclass(frozen=True)
class VoiceCue:
    slug: str
    start: float
    text: str


ELEVENLABS_VOICE_ID = "mX9kx5zm1mLVBH0XEPrz"
ELEVENLABS_MODEL_ID = "eleven_multilingual_v2"
ELEVENLABS_SETTINGS = {
    "stability": 0.52,
    "similarity_boost": 0.86,
    "style": 0.08,
    "use_speaker_boost": True,
    "speed": 0.98,
}
VOICE_CUES = (
    VoiceCue("hook", 0.06, "C1 English. Choose now."),
    VoiceCue("reveal", 4.48, "B."),
    VoiceCue("explanation", 5.42, "Not until triggers inversion."),
    VoiceCue("formula", 7.18, "Did before I."),
)
ANAYA_UI_EXPORTS = {
    cue.slug: AUDIO_DIR / f"anaya_{cue.slug}_ui.mp3"
    for cue in VOICE_CUES
}


def clamp(value: float, low: float = 0.0, high: float = 1.0) -> float:
    return max(low, min(high, value))


def progress(time: float, start: float, end: float) -> float:
    if end <= start:
        return 1.0
    return clamp((time - start) / (end - start))


def ease_out(value: float) -> float:
    value = clamp(value)
    return 1.0 - (1.0 - value) ** 4


def ease_in_out(value: float) -> float:
    value = clamp(value)
    return value * value * (3.0 - 2.0 * value)


def lerp(start: float, end: float, amount: float) -> float:
    return start + (end - start) * amount


def blend_color(first: tuple[int, int, int], second: tuple[int, int, int], amount: float) -> tuple[int, int, int]:
    amount = clamp(amount)
    return tuple(round(first[i] * (1.0 - amount) + second[i] * amount) for i in range(3))


def alpha(color: tuple[int, int, int], amount: float) -> tuple[int, int, int, int]:
    return (*color, round(255 * clamp(amount)))


def center_text(draw: ImageDraw.ImageDraw, y: float, text: str, typeface: ImageFont.FreeTypeFont, fill: tuple[int, ...], x: float = AXIS) -> None:
    draw.text((x, y), text, font=typeface, fill=fill, anchor="mm")


def draw_center_segments(draw: ImageDraw.ImageDraw, y: float, segments: list[tuple[str, ImageFont.FreeTypeFont, tuple[int, ...]]], x: float = AXIS) -> None:
    widths = [draw.textlength(text, font=typeface) for text, typeface, _ in segments]
    cursor = x - sum(widths) / 2
    for (text, typeface, fill), width in zip(segments, widths):
        draw.text((cursor, y), text, font=typeface, fill=fill, anchor="lm")
        cursor += width


def centered_option_positions(
    draw: ImageDraw.ImageDraw,
    letter: str,
    text: str,
    gap: float = 42.0,
) -> tuple[float, float, float, float]:
    letter_width = draw.textlength(letter, font=F["option_letter"])
    text_width = draw.textlength(text, font=F["option"])
    total = letter_width + gap + text_width
    left = AXIS - total / 2
    letter_center = left + letter_width / 2
    text_left = left + letter_width + gap
    text_center = text_left + text_width / 2
    return letter_center, text_center, text_left, text_left + text_width


def centered_token_positions(
    draw: ImageDraw.ImageDraw,
    tokens: tuple[str, ...],
    gap: float = 28.0,
) -> dict[str, float]:
    widths = [draw.textlength(token, font=F["formula"]) for token in tokens]
    total = sum(widths) + gap * (len(tokens) - 1)
    cursor = AXIS - total / 2
    positions: dict[str, float] = {}
    for token, width in zip(tokens, widths):
        positions[token] = cursor + width / 2
        cursor += width + gap
    return positions


BRAND_LOGO = Image.open(LOGO_PATH).convert("RGBA").resize((LOGO_SIZE, LOGO_SIZE), Image.Resampling.LANCZOS) if LOGO_PATH.exists() else None


def blank_frame() -> Image.Image:
    return Image.new("RGBA", (W, H), (*CANVAS, 255))


def draw_brand(frame: Image.Image, fade: float = 1.0) -> None:
    draw = ImageDraw.Draw(frame)
    if BRAND_LOGO is not None:
        logo = BRAND_LOGO.copy()
        logo.putalpha(logo.getchannel("A").point(lambda value: round(value * clamp(fade))))
        frame.alpha_composite(logo, (AXIS - LOGO_SIZE // 2, LOGO_TOP))
    draw.line((438, LOGO_RULE_Y, 642, LOGO_RULE_Y), fill=alpha(GREEN, 0.42 * fade), width=2)


def draw_hook(time: float, fade: float = 1.0) -> Image.Image:
    frame = blank_frame()
    entrance = ease_out(progress(time, 0.0, 0.24))
    draw_brand(frame, fade)
    draw = ImageDraw.Draw(frame)
    shift = lerp(15, 0, entrance)
    color = alpha(INK, fade)
    center_text(draw, HOOK_Y - 36 + shift, "C1 English", F["hook"], alpha(GREEN, fade))
    center_text(draw, HOOK_Y + 44 + shift, "choose before the timer ends", F["hook"], color)
    underline = ease_out(progress(time, 0.10, 0.38)) * fade
    draw.line((390, HOOK_Y + 1, 390 + 300 * underline, HOOK_Y + 1), fill=alpha(ORANGE, underline), width=5)
    return frame


def question_line(draw: ImageDraw.ImageDraw, y: float, segments: list[tuple[str, ImageFont.FreeTypeFont, tuple[int, ...]]]) -> None:
    draw_center_segments(draw, y, segments)


def draw_question(time: float, reveal: float = 0.0, opacity: float = 1.0) -> Image.Image:
    frame = blank_frame()
    draw_brand(frame, opacity)
    draw = ImageDraw.Draw(frame)
    entrance = ease_out(progress(time, TIMELINE["hook_end"], TIMELINE["question_end"]))
    y_shift = lerp(28, 0, entrance)
    q_color = alpha(INK, opacity)
    question_line(
        draw,
        QUESTION_LINE_1_Y + y_shift,
        [
            (CONTENT["question_line_1"][:9], F["question_bold"], alpha(ORANGE, opacity)),
            (CONTENT["question_line_1"][9:], F["question"], q_color),
        ],
    )
    question_line(draw, QUESTION_LINE_2_Y + y_shift, [(CONTENT["question_line_2"], F["question"], q_color)])
    draw.line((365, QUESTION_LINE_1_Y + 46 + y_shift, 515, QUESTION_LINE_1_Y + 46 + y_shift), fill=alpha(ORANGE, opacity), width=4)
    prompt_alpha = ease_out(progress(time, TIMELINE["question_end"], TIMELINE["question_end"] + 0.18)) * opacity
    center_text(draw, PROMPT_Y, "Choose before the reveal", F["prompt"], alpha(GREEN_MUTED, prompt_alpha))

    for y in OPTION_RULE_Y:
        draw.line((CONTENT_LEFT, y, CONTENT_RIGHT, y), fill=alpha(LINE, opacity), width=2)
    for index, (letter, text) in enumerate(CONTENT["options"]):
        row_alpha = ease_out(progress(time, TIMELINE["question_end"] + index * 0.08, TIMELINE["question_end"] + 0.28 + index * 0.08)) * opacity
        option_color = blend_color(INK, CANVAS, 1.0 - row_alpha)
        if reveal > 0 and letter != CONTENT["correct_letter"]:
            option_color = blend_color(option_color, CANVAS, 0.70 * reveal)
        if reveal > 0 and letter == CONTENT["correct_letter"]:
            option_color = blend_color(option_color, GREEN, 0.65 * reveal)
        letter_center, text_center, text_left, text_right = centered_option_positions(draw, letter, text)
        center_text(draw, OPTION_CENTER_Y[index], letter, F["option_letter"], option_color, letter_center)
        center_text(draw, OPTION_CENTER_Y[index], text, F["option"], option_color, text_center)
        if reveal > 0 and letter == CONTENT["correct_letter"]:
            underline = ease_out(progress(reveal, 0.02, 0.42))
            draw.line(
                (text_left, OPTION_CENTER_Y[1] + 47, text_left + (text_right - text_left) * underline, OPTION_CENTER_Y[1] + 47),
                fill=alpha(ORANGE, underline * opacity),
                width=5,
            )
    return frame


def countdown_value(time: float) -> tuple[str, float]:
    start = TIMELINE["question_end"]
    elapsed = max(0.0, time - start)
    if elapsed < 1.0:
        return "3", 1.0 - elapsed
    if elapsed < 2.0:
        return "2", 2.0 - elapsed
    if elapsed < 3.0:
        return "1", 3.0 - elapsed
    return "", 0.0


def draw_answer_scene(time: float) -> Image.Image:
    frame = draw_question(time)
    draw = ImageDraw.Draw(frame)
    value, remaining = countdown_value(time)
    if value:
        center_text(draw, COUNTDOWN_Y, value, F["countdown"], GREEN)
        draw.line((330, COUNTDOWN_Y + 47, 750, COUNTDOWN_Y + 47), fill=LINE, width=2)
        draw.line((330, COUNTDOWN_Y + 47, 330 + 420 * remaining, COUNTDOWN_Y + 47), fill=ORANGE, width=5)
    else:
        draw.line((330, COUNTDOWN_Y + 47, 750, COUNTDOWN_Y + 47), fill=alpha(ORANGE, 0.75), width=5)
    return frame


def draw_reveal(time: float) -> Image.Image:
    reveal = ease_out(progress(time, TIMELINE["answer_end"], TIMELINE["reveal_end"]))
    frame = draw_question(time, reveal=reveal)
    draw = ImageDraw.Draw(frame)
    center_text(draw, COUNTDOWN_Y, "B", F["countdown"], alpha(GREEN, reveal))
    draw.line((330, COUNTDOWN_Y + 47, 750, COUNTDOWN_Y + 47), fill=alpha(GREEN, reveal), width=5)
    return frame


def draw_explanation(time: float) -> Image.Image:
    frame = blank_frame()
    draw_brand(frame)
    draw = ImageDraw.Draw(frame)
    intro = ease_out(progress(time, TIMELINE["reveal_end"], TIMELINE["reveal_end"] + 0.30))
    line_alpha = intro
    question_line(
        draw,
        EXPLAIN_Y,
        [("When ‘not until’ begins the sentence,", F["explanation"], alpha(INK, line_alpha))],
    )
    question_line(
        draw,
        EXPLAIN_Y + 95,
        [("the auxiliary comes before the subject.", F["explanation"], alpha(INK, line_alpha))],
    )

    transfer = ease_in_out(progress(time, 6.45, 7.22))

    # The auxiliary physically crosses the subject, making inversion visible instead of merely naming it.
    # Keeping the three tokens separate prevents a doubled phrase during the hand-off.
    normal_positions = centered_token_positions(draw, ("I", "did", "understand"))
    inverted_positions = centered_token_positions(draw, ("did", "I", "understand"))
    did_x = lerp(normal_positions["did"], inverted_positions["did"], transfer)
    i_x = lerp(normal_positions["I"], inverted_positions["I"], transfer)
    understand_x = inverted_positions["understand"]
    token_alpha = 0.35 + 0.65 * ease_out(progress(time, 6.45, 6.72))
    center_text(draw, TRANSFER_Y, "I", F["formula"], alpha(INK, token_alpha), i_x)
    center_text(draw, TRANSFER_Y, "did", F["formula"], alpha(GREEN, token_alpha), did_x)
    center_text(draw, TRANSFER_Y, "understand", F["formula"], alpha(INK, token_alpha), understand_x)
    if transfer > 0.7:
        underline = ease_out(progress(transfer, 0.7, 1.0))
        did_width = draw.textlength("did", font=F["formula"])
        draw.line(
            (did_x - did_width / 2, TRANSFER_Y + 31, did_x - did_width / 2 + did_width * underline, TRANSFER_Y + 31),
            fill=alpha(ORANGE, underline),
            width=3,
        )

    formula_alpha = ease_out(progress(time, 7.22, 7.55))
    center_text(draw, FORMULA_Y, CONTENT["formula"], F["formula"], alpha(ORANGE, formula_alpha))
    return frame


def draw_closing(time: float) -> Image.Image:
    close_progress = ease_out(progress(time, TIMELINE["explanation_end"], TIMELINE["loop_start"]))
    frame = blank_frame()
    draw_brand(frame)
    draw = ImageDraw.Draw(frame)
    center_text(draw, CLOSE_Y - 34, "Save this for Cambridge", F["close"], INK)
    center_text(draw, CLOSE_Y + 44, "Use of English.", F["close"], INK)
    center_text(draw, WORDMARK_Y, CONTENT["wordmark"], F["wordmark"], GREEN_MUTED)
    draw.line((390, WORDMARK_Y + 43, 690, WORDMARK_Y + 43), fill=alpha(ORANGE, 0.78), width=3)
    if time >= TIMELINE["loop_start"]:
        # Fade toward the exact opening frame so the exported clip can loop cleanly.
        hook = draw_hook(0.0, fade=1.0)
        fade = ease_in_out(progress(time, TIMELINE["loop_start"], LAST_FRAME_TIME))
        return Image.blend(frame, hook, fade)
    # Give the CTA a small upward settle so it does not feel like a static end card.
    if close_progress < 1.0:
        shifted = Image.new("RGBA", (W, H), (*CANVAS, 255))
        shifted.alpha_composite(frame, (0, round(10 * (1.0 - close_progress))))
        return shifted
    return frame


def render_frame(time: float) -> Image.Image:
    if time < TIMELINE["hook_end"]:
        return draw_hook(time)
    if time < TIMELINE["question_end"]:
        return draw_question(time)
    if time < TIMELINE["answer_end"]:
        return draw_answer_scene(time)
    if time < TIMELINE["reveal_end"]:
        return draw_reveal(time)
    if time < TIMELINE["explanation_end"]:
        return draw_explanation(time)
    return draw_closing(time)


def run(command: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(command, check=True, text=True, capture_output=True)


def tool_path(name: str) -> str:
    path = shutil.which(name)
    if not path:
        raise RuntimeError(f"{name} is required")
    return path


def media_duration(path: Path) -> float:
    result = run([tool_path("ffprobe"), "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)])
    return float(result.stdout.strip())


def load_secret(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if value:
        return value
    env_path = PROJECT / ".env.local"
    if not env_path.exists():
        return ""
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            if key.strip() == name:
                return value.strip().strip("\"'")
    return ""


def generate_voice(cue: VoiceCue, api_key: str) -> Path:
    identity = {
        "voice_id": ELEVENLABS_VOICE_ID,
        "model_id": ELEVENLABS_MODEL_ID,
        "settings": ELEVENLABS_SETTINGS,
        "text": cue.text,
    }
    digest = hashlib.sha256(json.dumps(identity, sort_keys=True).encode("utf-8")).hexdigest()[:12]
    raw = AUDIO_DIR / f"{cue.slug}_{digest}.mp3"
    if raw.exists():
        return raw
    payload = {"text": cue.text, "model_id": ELEVENLABS_MODEL_ID, "seed": 250726, "voice_settings": ELEVENLABS_SETTINGS}
    request = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128",
        data=json.dumps(payload).encode("utf-8"),
        headers={"xi-api-key": api_key, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            raw.write_bytes(response.read())
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")[:500]
        raise RuntimeError(f"ElevenLabs TTS failed with HTTP {error.code}: {detail}") from error
    return raw


def generate_system_voice(cue: VoiceCue) -> Path:
    """Fallback for library voices that the current ElevenLabs API workspace cannot export."""
    digest = hashlib.sha256(f"hazel6|{cue.slug}|{cue.text}".encode("utf-8")).hexdigest()[:12]
    raw = AUDIO_DIR / f"{cue.slug}_{digest}_hazel.wav"
    if raw.exists():
        return raw
    script = f"""
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice('Microsoft Hazel Desktop')
$s.Rate = 6
$s.Volume = 92
$s.SetOutputToWaveFile('{str(raw).replace("'", "''")}')
$s.Speak('{cue.text.replace("'", "''")}')
$s.Dispose()
"""
    encoded = __import__("base64").b64encode(script.encode("utf-16le")).decode("ascii")
    subprocess.run(["powershell", "-NoProfile", "-EncodedCommand", encoded], check=True, capture_output=True, text=True)
    return raw


async def synthesize_voices() -> list[tuple[VoiceCue, Path, float]]:
    api_key = load_secret("ELEVENLABS_API_KEY")
    if not api_key and any(not path.exists() for path in ANAYA_UI_EXPORTS.values()):
        raise RuntimeError("ELEVENLABS_API_KEY is required")
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    prepared: list[tuple[VoiceCue, Path, float]] = []
    for cue in VOICE_CUES:
        ui_export = ANAYA_UI_EXPORTS[cue.slug]
        if ui_export.exists():
            raw = ui_export
            print(f"ELEVENLABS: using local Anaya UI export for {cue.slug}")
        else:
            try:
                raw = await asyncio.to_thread(generate_voice, cue, api_key)
            except RuntimeError as error:
                if "paid_plan_required" not in str(error):
                    raise
                print("ELEVENLABS: library voice unavailable through this API key; using Microsoft Hazel Desktop fallback")
                raw = await asyncio.to_thread(generate_system_voice, cue)
        trimmed = AUDIO_DIR / f"{raw.stem}_trimmed.wav"
        run([
            tool_path("ffmpeg"), "-y", "-i", str(raw),
            "-af", "silenceremove=start_periods=1:start_silence=0.01:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.01:start_threshold=-45dB,areverse",
            "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(trimmed),
        ])
        duration = media_duration(trimmed)
        prepared.append((cue, trimmed, duration))
    return prepared


def read_mono_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as handle:
        if handle.getframerate() != 48000 or handle.getnchannels() != 1:
            raise RuntimeError(f"Unexpected WAV format: {path}")
        samples = np.frombuffer(handle.readframes(handle.getnframes()), dtype=np.int16)
    return samples.astype(np.float32) / 32768.0


def write_stereo_wav(path: Path, samples: np.ndarray) -> None:
    peak = float(np.max(np.abs(samples)))
    if peak > 0.96:
        samples *= 0.96 / peak
    stereo = np.stack((samples, samples), axis=1)
    pcm = np.int16(np.clip(stereo, -1.0, 1.0) * 32767)
    with wave.open(str(path), "wb") as handle:
        handle.setnchannels(2)
        handle.setsampwidth(2)
        handle.setframerate(48000)
        handle.writeframes(pcm.tobytes())


def add_tone(track: np.ndarray, start: float, frequency: float, level: float = 0.018, duration: float = 0.07) -> None:
    first = round(start * 48000)
    count = min(round(duration * 48000), len(track) - first)
    if count <= 0:
        return
    local = np.arange(count, dtype=np.float64) / 48000
    envelope = np.exp(-38 * local) * np.minimum(1.0, local / 0.003)
    track[first : first + count] += (level * envelope * np.sin(2 * np.pi * frequency * local)).astype(np.float32)


def mix_audio(prepared: list[tuple[VoiceCue, Path, float]]) -> list[str]:
    sample_count = round(DURATION * 48000)
    mix = np.zeros(sample_count, dtype=np.float32)
    report: list[str] = []
    for cue, path, duration in prepared:
        samples = read_mono_wav(path)
        active = samples[np.abs(samples) > 0.002]
        rms = float(np.sqrt(np.mean(active**2))) if len(active) else 0.01
        samples *= min(3.0, 0.105 / max(rms, 1e-6))
        first = round(cue.start * 48000)
        last = min(sample_count, first + len(samples))
        mix[first:last] += samples[: last - first]
        report.append(f"{cue.slug}={cue.start:.2f}..{cue.start + duration:.2f}s")
    for tick in (2.42, 3.42, 4.42):
        add_tone(mix, tick, 740, level=0.012)
    add_tone(mix, 4.48, 1120, level=0.020, duration=0.10)
    add_tone(mix, 7.26, 430, level=0.010, duration=0.09)
    fade_start = round((TIMELINE["loop_start"] - 0.04) * 48000)
    mix[fade_start:] *= np.linspace(1.0, 0.0, sample_count - fade_start)
    mix *= 1.25
    write_stereo_wav(MIX_PATH, mix)
    return report


def render_frames() -> None:
    if FRAMES_DIR.exists():
        shutil.rmtree(FRAMES_DIR)
    FRAMES_DIR.mkdir(parents=True)
    for frame_number in range(FRAME_COUNT):
        render_frame(frame_number / FPS).convert("RGB").save(FRAMES_DIR / f"{frame_number:05d}.png", compress_level=2)


def encode_master() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    run([
        tool_path("ffmpeg"), "-y", "-framerate", str(FPS), "-i", str(FRAMES_DIR / "%05d.png"),
        "-i", str(MIX_PATH), "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", f"{DURATION:.3f}", str(MASTER_PATH),
    ])


def make_sheet(times: list[float], columns: int, cell_width: int, cell_height: int, path: Path) -> None:
    rows = math.ceil(len(times) / columns)
    gutter = 10
    sheet = Image.new("RGB", (columns * cell_width + (columns - 1) * gutter, rows * cell_height + (rows - 1) * gutter), (224, 229, 225))
    for index, time in enumerate(times):
        frame = render_frame(time).convert("RGB")
        frame.thumbnail((cell_width, cell_height), Image.Resampling.LANCZOS)
        column = index % columns
        row = index // columns
        x = column * (cell_width + gutter) + (cell_width - frame.width) // 2
        y = row * (cell_height + gutter) + (cell_height - frame.height) // 2
        sheet.paste(frame, (x, y))
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path)


def draw_width(text: str, typeface: ImageFont.FreeTypeFont) -> float:
    probe = ImageDraw.Draw(Image.new("RGB", (W, H), CANVAS))
    return probe.textlength(text, font=typeface)


def assert_content() -> list[str]:
    checks = [
        (CONTENT["correct_letter"] == "B", "correct answer remains B"),
        (CONTENT["correct_text"] == "did I understand", "correct text is unchanged"),
        (LOGO_TOP >= TT_TOP_UI_SAFE_Y + 20, "logo clears TikTok top navigation"),
        (OPTION_RULE_Y[-1] <= TT_BOTTOM_UI_RISK_Y - 100, "options clear TikTok lower caption area"),
        (draw_width("choose before the timer ends", F["hook"]) <= CONTENT_RIGHT - CONTENT_LEFT, "hook fits the safe content width"),
        (draw_width("Save this for Cambridge", F["close"]) <= CONTENT_RIGHT - CONTENT_LEFT, "closing CTA fits the safe content width"),
        (TIMELINE["answer_end"] < 4.6, "answer period ends before the reveal deadline"),
        (DURATION < 10.0, "runtime stays under ten seconds"),
    ]
    failures = [message for passed, message in checks if not passed]
    if failures:
        raise RuntimeError("; ".join(failures))
    return [message for _, message in checks]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--storyboard-only", action="store_true")
    parser.add_argument("--frame-time", type=float)
    args = parser.parse_args()
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    checks = assert_content()
    if args.frame_time is not None:
        OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
        preview = OUTPUT_DIR / f"frame_{args.frame_time:.2f}.png"
        render_frame(args.frame_time).convert("RGB").save(preview)
        print(f"FRAME={preview}")
        return
    storyboard = OUTPUT_DIR / "storyboard_not_until.png"
    contact = OUTPUT_DIR / "timeline_not_until.png"
    make_sheet([0.0, 0.55, 1.10, 1.85, 2.55, 3.45, 4.20, 4.80, 5.55, 6.65, 7.45, 8.25, 9.15], 5, 216, 384, storyboard)
    make_sheet(np.linspace(0.0, LAST_FRAME_TIME, 30).tolist(), 6, 180, 320, contact)
    if args.storyboard_only:
        print(f"STORYBOARD={storyboard}")
        print(f"CONTACT_SHEET={contact}")
        for item in checks:
            print(f"ASSERT PASS: {item}")
        return
    voices = asyncio.run(synthesize_voices())
    audio_report = mix_audio(voices)
    render_frames()
    encode_master()
    print(f"MASTER={MASTER_PATH}")
    print(f"STORYBOARD={storyboard}")
    print(f"CONTACT_SHEET={contact}")
    for item in checks:
        print(f"ASSERT PASS: {item}")
    for item in audio_report:
        print(f"AUDIO: {item}")


if __name__ == "__main__":
    main()
