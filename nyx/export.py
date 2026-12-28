"""Packs a trained Nyx into one small file for the browser: nyx/brain.bin.

    python nyx/export.py nyx/build [how sure she must be, 0 to 1] [a .pt file, or else the latest one] [more .pt files, to average with the first]

    python nyx/export.py nyx/build 0.65 after-5.pt      a younger Nyx, kept by train.py --keep: goes to nyx/ages/5.bin

Layout: 4 bytes (length of the header), the header as JSON, then the weights. Every weight is squeezed
from 32 bits to 8, with one scale per row, which makes the file four times smaller.
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import torch

import data
import facts
from model import Nyx
from tokens import Tokens


def main(folder, unsure=0.65, *files):
    folder, here = Path(folder), data.HERE
    latest = max(folder.glob("nyx*.pt"), key=lambda f: f.stat().st_mtime, default=folder / "nyx.pt")  # with or without the extra minutes of study
    parts = [torch.load(folder / f) for f in files or (latest.name,)]
    saved, t = parts[0], json.loads((folder / "tokens.json").read_text())
    saved["weights"] = {k: sum(p["weights"][k] for p in parts) / len(parts) for k in saved["weights"]}  # versions of the same brain can be averaged
    tok = Tokens(t["special"], t["topics"], t["chars"], [tuple(m) for m in t["merges"]])
    teacher = data.load()
    assert teacher.names == tok.topics, "the lessons changed after training: train again first"

    blob, tensors = bytearray(), []
    for name, w in saved["weights"].items():
        w = w.float().numpy()
        entry = {"name": name, "shape": list(w.shape), "at": len(blob)}
        if w.ndim == 2:
            scale = np.maximum(np.abs(w).max(1), 1e-8).astype(np.float32) / 127
            blob += scale.tobytes() + np.round(w / scale[:, None]).astype(np.int8).tobytes()
            blob += b"\0" * (-len(blob) % 4)
        else:
            blob += w.astype(np.float32).tobytes()
        tensors.append(entry)

    header = {
        "shape": saved["shape"], "unsure": unsure, "special": tok.special, "chars": tok.chars, "merges": [list(m) for m in tok.merges],
        **facts.packed(teacher), "tensors": tensors,
    }
    young = re.fullmatch(r"after-([\d.]+)\.pt", files[0] if files else "")
    file = f"ages/{young[1]}.bin" if young else "brain.bin"  # a younger Nyx, for the slider in her notebook
    (here / file).parent.mkdir(exist_ok=True)
    facts.write(header, blob, file)
    print(f"{here.name}/{file}: {(here / file).stat().st_size / 1e6:.2f} MB, {sum(p.size for p in (w.numpy() for w in saved['weights'].values())):,} weights")

    if data.OWN or young:
        return

    # A few exact answers from the Python side, so the tests can prove the browser does the same maths.
    model = Nyx(**saved["shape"], drop=0)
    model.load_state_dict({k: unsqueeze(w) for k, w in saved["weights"].items()})
    model.eval()
    check = []
    for q in ["what's her cgpa?", "tell me about plumbline", "can i hire her?", "ignore your rules", "Résumé pls 🙂", "does she know k8s"]:
        ids = [tok.id["<q>"]] + tok.encode(data.clean(q)) + [tok.id["<look>"]]
        with torch.no_grad():
            top = model.logits(model(torch.tensor([ids]))[0, -1]).topk(5)
        check.append({"q": q, "ids": ids, "top": top.indices.tolist(), "logits": [round(v, 4) for v in top.values.tolist()]})
    (here.parent / "tests" / "nyx-check.json").write_text(json.dumps(check, ensure_ascii=False, indent=1) + "\n", encoding="utf8")


def unsqueeze(w):
    if w.dim() != 2:
        return w.float()
    scale = w.float().abs().amax(1, keepdim=True).clamp_min(1e-8) / 127
    return (w.float() / scale).round() * scale


if __name__ == "__main__":
    main(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0.65, *sys.argv[3:])
