#!/usr/bin/env python3
"""Junta base.apk (aapt2 link) + classes.dex + assets/ num unico APK sem duplicar entradas."""
import os
import sys
import zipfile

base, dex, assets, out = sys.argv[1:5]
DATE = (2026, 1, 1, 0, 0, 0)


def add(zf, arcname, data, ctype=zipfile.ZIP_DEFLATED):
    info = zipfile.ZipInfo(arcname, date_time=DATE)
    info.compress_type = ctype
    info.external_attr = 0o644 << 16
    zf.writestr(info, data)


with zipfile.ZipFile(base) as src, zipfile.ZipFile(out, "w") as dst:
    seen = set()
    for info in src.infolist():
        if info.is_dir():
            continue
        seen.add(info.filename)
        add(dst, info.filename, src.read(info.filename), info.compress_type)
    if "classes.dex" not in seen:
        with open(dex, "rb") as f:
            add(dst, "classes.dex", f.read())
    for root, _, files in os.walk(assets):
        for name in sorted(files):
            path = os.path.join(root, name)
            rel = os.path.relpath(path, assets).replace(os.sep, "/")
            arc = "assets/" + rel
            if arc in seen:
                continue
            with open(path, "rb") as f:
                add(dst, arc, f.read())
            seen.add(arc)

with zipfile.ZipFile(out) as z:
    names = z.namelist()
    assert "classes.dex" in names and "AndroidManifest.xml" in names and "resources.arsc" in names, names
    assert len(names) == len(set(names)), "entrada duplicada no APK"
    print("merge_apk: %d entradas, %d bytes" % (len(names), os.path.getsize(out)))
