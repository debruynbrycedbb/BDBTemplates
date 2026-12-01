"""Packs each folder in kits/ into downloads/<kit>.zip and writes js/kits-data.js
(file list and zip size, shown on kits.html).

Run it after changing anything in kits/:   python3 tools/build-kits.py
"""
import json
import os
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KITS = os.path.join(ROOT, "kits")
OUT = os.path.join(ROOT, "downloads")
SKIP = {".DS_Store", "Thumbs.db"}
os.makedirs(OUT, exist_ok=True)


def tree(folder):
    """A short folder tree: files at the top level, folders with a file count."""
    lines = []
    entries = sorted(os.listdir(folder), key=lambda n: (os.path.isdir(os.path.join(folder, n)), n))
    for name in entries:
        if name in SKIP:
            continue
        path = os.path.join(folder, name)
        if os.path.isdir(path):
            files = [f for f in sorted(os.listdir(path)) if f not in SKIP]
            if len(files) <= 3:
                lines.append(f"{name}/")
                lines += [f"  {f}" for f in files]
            else:
                lines.append(f"{name}/  ({len(files)} files)")
        else:
            lines.append(name)
    return lines


data = {}
for kit in sorted(os.listdir(KITS)):
    src = os.path.join(KITS, kit)
    if not os.path.isdir(src) or kit.startswith("_"):
        continue
    zip_path = os.path.join(OUT, f"{kit}-kit.zip")
    count = 0
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for base, dirs, files in os.walk(src):
            dirs[:] = sorted(d for d in dirs if not d.startswith("."))
            for f in sorted(files):
                if f in SKIP or f.startswith("."):
                    continue
                full = os.path.join(base, f)
                z.write(full, os.path.join(f"{kit}-kit", os.path.relpath(full, src)))
                count += 1
    size = os.path.getsize(zip_path)
    data[kit] = {
        "zip": f"downloads/{kit}-kit.zip",
        "size": f"{size / 1048576:.1f} MB" if size > 1048576 else f"{round(size / 1024)} KB",
        "files": count,
        "tree": tree(src),
    }
    print(f"{kit}: {count} files, {data[kit]['size']}")

with open(os.path.join(ROOT, "js", "kits-data.js"), "w") as fh:
    fh.write("/* Written by tools/build-kits.py: don't edit by hand. */\n")
    fh.write("window.KIT_FILES = " + json.dumps(data, indent=2) + ";\n")
