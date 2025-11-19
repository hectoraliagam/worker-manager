from fastapi import FastAPI, Form, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import os
import subprocess
import tempfile

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------
# UTILIDADES
# -----------------------------
def ensure_dir(path: str):
    os.makedirs(path, exist_ok=True)

async def save_upload_file(upload: UploadFile, dest_path: str):
    content = await upload.read()
    with open(dest_path, "wb") as f:
        f.write(content)
    return dest_path

def get_duration(file_path: str) -> float:
    result = subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        file_path
    ])
    return float(result.decode().strip())

# -----------------------------
# RUTAS DE TEXTO
# -----------------------------
@app.post("/save-text/")
async def save_text(volume: int = Form(...), story: int = Form(...), path: str = Form(...), content: str = Form(...)):
    folder_path = os.path.join(path, f"vol_{volume}")
    ensure_dir(folder_path)
    file_path = os.path.join(folder_path, f"historia_{story}.txt")
    with open(file_path, "w", encoding="utf-8", newline="") as f:
        f.write(content)
    return {"message": f"Archivo guardado en {file_path}"}

@app.post("/load-text/")
async def load_text(volume: int = Form(...), story: int = Form(...), path: str = Form(...)):
    file_path = os.path.join(path, f"vol_{volume}", f"historia_{story}.txt")
    if not os.path.exists(file_path):
        return {"exists": False, "content": ""}
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()
    return {"exists": True, "content": content}

@app.post("/save-prompt/")
async def save_prompt(filePath: str = Form(...), content: str = Form(...)):
    folder = os.path.dirname(filePath)
    ensure_dir(folder)
    with open(filePath, "w", encoding="utf-8", newline="") as f:
        f.write(content)
    return {"message": f"Archivo guardado en {filePath}"}

@app.post("/load-prompt/")
async def load_prompt(filePath: str = Form(...)):
    if not os.path.exists(filePath):
        return {"exists": False, "content": ""}
    with open(filePath, "r", encoding="utf-8") as f:
        content = f.read()
    return {"exists": True, "content": content}

@app.post("/load-text-work/")
async def load_text_work(volume: int = Form(...), path: str = Form(...)):
    try:
        texts_dir = os.path.join(path, "texts")
        ensure_dir(texts_dir)
        file_path = os.path.join(texts_dir, f"vol_{volume}.txt")
        if not os.path.exists(file_path):
            return {"exists": False, "content": ""}
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
        return {"exists": True, "content": content}
    except Exception as e:
        return {"error": str(e)}

@app.post("/save-text-work/")
async def save_text_work(volume: int = Form(...), path: str = Form(...), content: str = Form(...)):
    try:
        texts_dir = os.path.join(path, "texts")
        ensure_dir(texts_dir)
        file_path = os.path.join(texts_dir, f"vol_{volume}.txt")
        with open(file_path, "w", encoding="utf-8", newline="") as f:
            f.write(content)
        return {"message": f"Archivo guardado en {file_path}"}
    except Exception as e:
        return {"error": str(e)}

# -----------------------------
# RUTA PARA CONSTRUIR VIDEO
# -----------------------------
@app.post("/build-video/")
async def build_video(
    volume: int = Form(...),
    path: str = Form(...),
    introFile: UploadFile | None = File(None),
    separatorFile: UploadFile | None = File(None),
    backgroundFile: UploadFile | None = File(None)
):
    try:
        main_audio = os.path.join(path, "audios", f"vol_{volume}.mp3")
        if not os.path.exists(main_audio):
            return JSONResponse({"error": f"No existe el audio principal: {main_audio}"}, status_code=400)

        output_dir = os.path.join(path, "output")
        os.makedirs(output_dir, exist_ok=True)
        output_file = os.path.join(output_dir, f"vol_{volume}.mp4")

        with tempfile.TemporaryDirectory() as temp_dir:

            def save_tmp(file: UploadFile, name: str):
                if file:
                    tmp_path = os.path.join(temp_dir, name)
                    with open(tmp_path, "wb") as f:
                        f.write(file.file.read())
                    return tmp_path
                return None

            intro_path = save_tmp(introFile, "intro.mp4")
            separator_path = save_tmp(separatorFile, "separator.mp3")
            bg_path = save_tmp(backgroundFile, "background.mp3")

            def convert_to_aac(src, name):
                out_path = os.path.join(temp_dir, name)
                subprocess.run([
                    "ffmpeg", "-y", "-i", src,
                    "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-ar", "44100",
                    out_path
                ], check=True)
                return out_path

            audio_parts = []
            if intro_path:
                intro_audio = os.path.join(temp_dir, "intro_audio.aac")
                subprocess.run([
                    "ffmpeg", "-y", "-i", intro_path, "-vn",
                    "-c:a", "aac", "-b:a", "192k", intro_audio
                ], check=True)
                audio_parts.append(intro_audio)

            separator_aac = None
            if separator_path:
                separator_aac = convert_to_aac(separator_path, "separator.aac")
                audio_parts.append(separator_aac)
            audio_parts.append(convert_to_aac(main_audio, f"vol_{volume}.aac"))
            if separator_aac:
                audio_parts.append(separator_aac)

            concat_txt = os.path.join(temp_dir, "concat.txt")
            with open(concat_txt, "w") as f:
                for af in audio_parts:
                    f.write(f"file '{af}'\n")
            merged_audio = os.path.join(temp_dir, "merged_audio.aac")
            subprocess.run([
                "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
                "-c:a", "aac", "-b:a", "192k",
                merged_audio
            ], check=True)

            final_audio = merged_audio
            if bg_path:
                bg_aac = convert_to_aac(bg_path, "bg.aac")
                mixed_audio = os.path.join(temp_dir, "final_audio.aac")
                subprocess.run([
                    "ffmpeg", "-y",
                    "-i", merged_audio,
                    "-i", bg_aac,
                    "-filter_complex", "amix=inputs=2:duration=longest:dropout_transition=0",
                    "-c:a", "aac", "-b:a", "192k",
                    mixed_audio
                ], check=True)
                final_audio = mixed_audio

            def get_duration(file_path):
                result = subprocess.run([
                    "ffprobe", "-v", "error", "-show_entries",
                    "format=duration", "-of",
                    "default=noprint_wrappers=1:nokey=1", file_path
                ], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
                return float(result.stdout)

            total_duration = get_duration(final_audio)
            black_video = os.path.join(temp_dir, "black.mp4")
            intro_duration = get_duration(intro_path) if intro_path else 0
            black_duration = max(0, total_duration - intro_duration)

            subprocess.run([
                "ffmpeg", "-y",
                "-f", "lavfi", "-i", f"color=c=black:s=1280x720:d={black_duration}",
                "-c:v", "libx264", "-tune", "stillimage", "-pix_fmt", "yuv420p",
                black_video
            ], check=True)

            videos_txt = os.path.join(temp_dir, "videos.txt")
            with open(videos_txt, "w") as f:
                if intro_path:
                    f.write(f"file '{intro_path}'\n")
                f.write(f"file '{black_video}'\n")
            video_combined = os.path.join(temp_dir, "video_combined.mp4")
            subprocess.run([
                "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", videos_txt,
                "-c:v", "libx264", "-pix_fmt", "yuv420p",
                "-an",
                video_combined
            ], check=True)

            subprocess.run([
                "ffmpeg", "-y",
                "-i", video_combined,
                "-i", final_audio,
                "-c:v", "copy",
                "-c:a", "aac",
                "-map", "0:v:0",
                "-map", "1:a:0",
                "-t", str(total_duration),
                output_file
            ], check=True)

        return {"ok": True, "output": output_file}

    except subprocess.CalledProcessError as e:
        return JSONResponse(content={"error": f"FFmpeg error: {e}"}, status_code=500)
    except Exception as e:
        return JSONResponse(content={"error": str(e)}, status_code=500)
