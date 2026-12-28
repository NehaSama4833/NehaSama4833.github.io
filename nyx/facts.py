"""Puts new facts, links and button texts into brain.bin. No training, and nothing to install.

    python nyx/facts.py

Everything she learned stays exactly as it is. A fact she never practised is quoted word for word until her next training.
"""
import json
import re
from collections import Counter

import data


def sentences_she_was_taught(topic):
    """Every sentence in this topic's 'say:' lines. Any other sentence in its answers has to come from the fact sheet, word for word."""
    lines = [line for scene in topic["scenes"] for line in scene["say"]] + [topic.get("plain", "")]
    parts = [part.strip() for line in lines for part in re.split(r"\{[\w.+]+\}", line)]
    return {s for part in parts if part for s in data.sentences(part)}


def packed(teacher):
    """The part of brain.bin that can change without training."""
    taught = {n: sentences_she_was_taught(v) for n, v in teacher.topics.items()}
    count = Counter(s for own in taught.values() for s in own)
    everywhere = {s for s, n in count.items() if n > 5}  # lines that fit any topic, like the ones for "tell me more"
    topics = [{"id": n, "label": v["label"], "go": v["go"], "facts": [list(teacher.sheet[i]) for i in v["facts"]], **{k: True for k in ("clock", "tech") if v.get(k)}, **({"must": v["must"]} if "must" in v else {}), **({"not": v["not"]} if "not" in v else {}), **({"sum": v["sum"]} if "sum" in v else {}),
               **({"args": {t: re.split(r"[(|)]", ways["arg"])[1] for t, ways in v["args"].items()}} if "args" in v else {}),
               **({"plain": v["plain"]} if "plain" in v else {} if v["facts"] or n.startswith("do:") else {"says": [line for scene in v["scenes"] for line in scene["say"]],
                    **({"her": [line for scene in v["scenes"][1:] for line in scene["say"]]} if n in ("compliment", "insult") else {})}),  # the second half of these lessons is about Neha, the first about Nyx
               **({"own": sorted(taught[n] - everywhere)} if v["facts"] and taught[n] - everywhere else {})} for n, v in teacher.topics.items()]
    return {"topics": topics, "tech": teacher.tech, "places": teacher.places, "gpus": teacher.gpus, "said": sorted(everywhere), **({"gone": "That's not on my sheet."} if data.OWN else {})}


def write(header, weights, file="brain.bin"):
    head = json.dumps(header, ensure_ascii=False, separators=(",", ":")).encode()
    head += b" " * (-(len(head) + 4) % 4)
    (data.HERE / file).write_bytes(len(head).to_bytes(4, "little") + head + bytes(weights))


if __name__ == "__main__":
    file = (data.HERE / "brain.bin").read_bytes()
    end = 4 + int.from_bytes(file[:4], "little")
    header, teacher = json.loads(file[4:end]), data.load()
    assert teacher.names == [t["id"] for t in header["topics"]], "a new topic has to be learned, so train her first"
    header.update(packed(teacher))
    write(header, file[end:])
    print("nyx/brain.bin has the new facts. Now run: npm test")
