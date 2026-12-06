#!/usr/bin/env python3
"""Monte un Short vertical (1080x1920) à partir de clips Kling 16:9.

Usage : python3 montage_short.py sortie.mp4 "clip1.mp4|Sous-titre 1" "clip2.mp4|Sous-titre 2" ...
- recadre au centre en 9:16 (le logo Kling, en bas à droite, sort du cadre)
- coupe le son d'origine des clips (pas de musique dans la série)
- incruste un sous-titre en français par clip
- enchaîne les clips avec des fondus de 0,5 s
"""
import subprocess, sys, json

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FADE = 0.5

def duree(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                   "-of", "json", path])
    return float(json.loads(out)["format"]["duration"])

def esc(t):
    return t.replace("\\", "\\\\").replace(":", "\\:").replace("'", "’").replace("%", "\\%")

def main():
    sortie, items = sys.argv[1], [a.split("|", 1) for a in sys.argv[2:]]
    cmd, filtres, durees = ["ffmpeg", "-y", "-v", "error"], [], []
    for i, (clip, texte) in enumerate(items):
        cmd += ["-i", clip]
        d = min(duree(clip), 10.0)
        durees.append(d)
        f = (f"[{i}:v]trim=0:{d},setpts=PTS-STARTPTS,fps=30,scale=-2:1920,crop=1080:1920,setsar=1")
        if texte.strip():
            f += (f",drawtext=fontfile={FONT}:text='{esc(texte)}':fontsize=72:fontcolor=white"
                  f":borderw=6:bordercolor=0x1f2a3a:x=(w-text_w)/2:y=h*0.78")
        filtres.append(f + f"[v{i}]")
    courant, offset = "[v0]", durees[0]
    for i in range(1, len(items)):
        offset -= FADE
        filtres.append(f"{courant}[v{i}]xfade=transition=fade:duration={FADE}:offset={offset:.3f}[x{i}]")
        courant, offset = f"[x{i}]", offset + durees[i]
    total = offset
    filtres.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{total:.3f}[a]")
    cmd += ["-filter_complex", ";".join(filtres), "-map", courant, "-map", "[a]",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-c:a", "aac", "-shortest", sortie]
    subprocess.run(cmd, check=True)
    print(f"OK : {sortie} ({total:.1f} s)")

if __name__ == "__main__":
    main()
