"""Puts new facts, links and button texts into brain.bin. No training, and nothing to install.

    python nyx/facts.py

Everything she learned stays exactly as it is. A fact she never practised is quoted word for word until her next training.
"""
import json
import re

import data


def sentences_she_was_taught(lessons):
    """Every sentence in the 'say:' lines. Any other sentence in an answer has to come from the fact sheet, word for word."""
    parts = [part.strip() for line in lessons.splitlines() if line.startswith(("say: ", "plain: ")) for part in re.split(r"\{[\w.+]+\}", line.partition(": ")[2])]
    return sorted({s for part in parts if part for s in data.sentences(part)})


def packed(teacher):
    """The part of brain.bin that can change without training."""
    topics = [{"id": n, "label": v["label"], "go": v["go"], "facts": [list(teacher.sheet[i]) for i in v["facts"]], **{k: True for k in ("clock", "tech") if v.get(k)}, **({"sum": v["sum"]} if "sum" in v else {}),
               **({"args": {t: re.split(r"[(|)]", ways["arg"])[1] for t, ways in v["args"].items()}} if "args" in v else {}),
               **({"plain": v["plain"]} if "plain" in v else {} if v["facts"] or n.startswith("do:") else {"plain": v["scenes"][0]["say"][0]})} for n, v in teacher.topics.items()]
    return {"topics": topics, "tech": teacher.tech, "places": teacher.places, "said": sentences_she_was_taught((data.HERE / "lessons.txt").read_text(encoding="utf8"))}


def write(header, weights):
    head = json.dumps(header, ensure_ascii=False, separators=(",", ":")).encode()
    head += b" " * (-(len(head) + 4) % 4)
    (data.HERE / "brain.bin").write_bytes(len(head).to_bytes(4, "little") + head + bytes(weights))


if __name__ == "__main__":
    file = (data.HERE / "brain.bin").read_bytes()
    end = 4 + int.from_bytes(file[:4], "little")
    header, teacher = json.loads(file[4:end]), data.load()
    assert teacher.names == [t["id"] for t in header["topics"]], "a new topic has to be learned, so train her first"
    header.update(packed(teacher))
    write(header, file[end:])
    print("nyx/brain.bin has the new facts. Now run: npm test")
