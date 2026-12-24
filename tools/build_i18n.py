"""Genera web/i18n_en.js (diccionario español → inglés) a partir de web/i18n/*.tsv."""
import json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
D = {}
for f in sorted((root / "web/i18n").glob("*.tsv")):
    for ln in f.read_text(encoding="utf-8").splitlines():
        if not ln.strip() or "\t" not in ln:
            continue
        es, en = ln.split("\t", 1)
        es = re.sub(r"\d+(?:[.,:]\d+)*", "#", es.strip())
        en = en.strip()
        if es.count("#") != en.count("#"):
            print("aviso #:", es, "→", en)
        D[es] = en
(root / "web/i18n_en.js").write_text("window.RE25_EN=" + json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";", encoding="utf-8")
print("i18n", len(D))
