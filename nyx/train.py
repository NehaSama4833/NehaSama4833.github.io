"""Trains Nyx from random numbers to a working brain, on an ordinary CPU.

    python nyx/train.py --minutes 60 --study 10                             # from scratch
    python nyx/train.py --resume nyx/brain.bin --minutes 20 --study 6       # teach the current Nyx more
    python nyx/export.py nyx/build                                          # pack the result into nyx/brain.bin
"""
import argparse
import json
import math
import random
import time
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F

import data
from model import Nyx
from tokens import Tokens, learn_merges

WEIGHT = {"question": 0.1, "topic": 6.0, "next": 1.5, "about": 4.0, "facts": 0.0, "answer": 1.0}


def to_ids(e, tok, whole):
    """One example -> token ids, and how much getting each token right is worth.
    Half of her practice stops once the topic is picked: that is the hard part, and it is five times shorter."""
    s = tok.id
    ids, worth = [], []

    def add(new, w):
        ids.extend(new)
        worth.extend([w] * len(new))

    if e["prev"]:
        add([s["<prev>"], tok.topic(e["prev"])], 0)
    add([s["<q>"]], 0)
    add(tok.encode(e["q"]) + [s["<look>"]], WEIGHT["question"])
    add([tok.topic(e["topics"][0])], WEIGHT["topic"])
    add([tok.topic(t) for t in e["topics"][1:]] + [s["<facts>"]], WEIGHT["about" if e["topics"][0].startswith("do:") else "next"])
    if not whole:
        return ids, worth
    for line in e["facts"]:
        add([s["<f>"]] + tok.encode(line), WEIGHT["facts"])
    add([s["<say>"]], 0)
    add(tok.encode(e["say"]) + [s["<end>"]], WEIGHT["answer"])
    return ids, worth


def make(job):
    seed, count, questions, tok, whole, study = job
    teacher, rng = data.load(data.outside(questions), study), random.Random(seed)
    ids, worth, ends = [], [], []
    for _ in range(count):
        a, b = to_ids(teacher.example(rng, whole), tok, whole)
        ids += a
        worth += b
        ends.append(len(ids))
    return np.array(ids, np.uint16), np.array(worth, np.float32), np.array(ends)


def texts(job):
    seed, count, questions = job
    teacher, rng = data.load(data.outside(questions)), random.Random(seed)
    out = []
    for _ in range(count):
        e = teacher.example(rng)
        out += [e["q"], *e["facts"], e["say"]]
    return out


class Pile:
    """All examples end to end, handed out in batches of similar length."""

    def __init__(self, shards):
        self.ids = np.concatenate([s[0] for s in shards])
        self.worth = np.concatenate([s[1] for s in shards])
        ends, base = [], 0
        for s in shards:
            ends.append(s[2] + base)
            base += len(s[0])
        self.ends = np.concatenate(ends)
        self.starts = np.concatenate([[0], self.ends[:-1]])

    def batches(self, tokens, rng, context, smudge=0.0, unk=0):
        while True:
            order = rng.permutation(len(self.ends))
            for chunk in np.array_split(order, max(1, len(order) // 8192)):
                chunk = chunk[np.argsort((self.ends - self.starts)[chunk], kind="stable")]
                groups, group, longest = [], [], 0
                for i in chunk:
                    n = min(self.ends[i] - self.starts[i], context)
                    if group and max(longest, n) * (len(group) + 1) > tokens:
                        groups.append(group)
                        group, longest = [], 0
                    group.append(i)
                    longest = max(longest, n)
                groups.append(group)
                for g in rng.permutation(len(groups)):
                    ids, worth = self.batch(groups[g], context)
                    if smudge:  # blot out a few words of the question, so she doesn't lean on any single one
                        ids[torch.from_numpy(rng.random(ids.shape) < smudge) & (worth > 0) & (worth < 1)] = unk
                    yield ids, worth

    def batch(self, rows, context):
        n = min(max(self.ends[i] - self.starts[i] for i in rows), context)
        ids, worth = np.zeros((len(rows), n), np.int64), np.zeros((len(rows), n), np.float32)
        for r, i in enumerate(rows):
            a, b = self.starts[i], min(self.ends[i], self.starts[i] + context)
            ids[r, : b - a], worth[r, : b - a] = self.ids[a:b], self.worth[a:b]
        return torch.from_numpy(ids), torch.from_numpy(worth)


@torch.no_grad()
def picks(model, tok, questions):
    """["certs" or "do:until certs"] for [(question, earlier topic)]: her topic, or her plan if the question needs thinking"""
    model.eval()
    lo, n, out = len(tok.special), len(tok.topics), []
    plain = [i for i, t in enumerate(tok.topics) if not t.startswith("do:")]
    for q, prev in questions:
        ids = ([tok.id["<prev>"], tok.topic(prev)] if prev else []) + [tok.id["<q>"]] + tok.encode(data.clean(q)) + [tok.id["<look>"]]
        plan = [int(model.logits(model(torch.tensor([ids]))[0, -1]).float()[lo : lo + n].argmax())]
        while tok.topics[plan[0]].startswith("do:") and len(plan) < 3:
            ids.append(lo + plan[-1])
            score = model.logits(model(torch.tensor([ids]))[0, -1]).float()
            best = max((i for i in plain if i not in plan), key=lambda i: score[lo + i])
            if score[lo + best] < score[tok.id["<facts>"]]:
                break
            plan.append(best)
        out.append(" ".join(tok.topics[i] for i in plan))
    model.train()
    return out


def right(got, want):
    return got in want or any(t in want for t in got.split()[1:])


def exam(model, tok, name="practice"):
    """-> share right on the questions she answers from the sheet, the same for the ones that need thinking, and the misses"""
    paper = data.read_exam((data.HERE / f"exam/{name}.txt").read_text(encoding="utf8"))
    got = picks(model, tok, [(q, prev) for q, _, prev in paper])
    marks = [(any(w.startswith("do:") for w in want), right(g, want), q, want, g) for (q, want, _), g in zip(paper, got)]
    share = lambda steps: (lambda m: sum(m) / max(1, len(m)))([ok for s, ok, *_ in marks if s == steps])
    return share(False), share(True), [(q, want, g) for _, ok, q, want, g in marks if not ok]


def earlier(path):
    """The tokenizer and weights of a Nyx that already exists: a build folder, or the packed brain.bin."""
    if path.is_dir():
        return json.loads((path / "tokens.json").read_text()), torch.load(path / "nyx.pt")["weights"]
    raw = path.read_bytes()
    size = int.from_bytes(raw[:4], "little")
    head, body, weights = json.loads(raw[4 : 4 + size]), raw[4 + size :], {}
    for t in head["tensors"]:
        rows, cols = (t["shape"] + [1])[:2]
        first = np.frombuffer(body, np.float32, rows, t["at"])  # a plain list of numbers, or one scale per row
        w = first if len(t["shape"]) == 1 else np.frombuffer(body, np.int8, rows * cols, t["at"] + rows * 4).reshape(rows, cols) * first[:, None]
        weights[t["name"]] = torch.from_numpy(np.array(w, np.float32))
    return {"special": head["special"], "topics": [t["id"] for t in head["topics"]], "chars": head["chars"], "merges": head["merges"]}, weights


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--questions", default=str(data.HERE / "build/questions"), help="folder for the public question sets, filled on the first run")
    ap.add_argument("--out", default=str(data.HERE / "build"))
    ap.add_argument("--short", type=int, default=600_000, help="question -> topic examples")
    ap.add_argument("--whole", type=int, default=160_000, help="question -> topic -> facts -> answer examples")
    ap.add_argument("--vocab", type=int, default=2048)
    ap.add_argument("--dim", type=int, default=128)
    ap.add_argument("--layers", type=int, default=4)
    ap.add_argument("--heads", type=int, default=4)
    ap.add_argument("--hidden", type=int, default=344)
    ap.add_argument("--tokens", type=int, default=4096, help="tokens per step")
    ap.add_argument("--lr", type=float, default=3e-3)
    ap.add_argument("--drop", type=float, default=0.1)
    ap.add_argument("--minutes", type=float, default=40)
    ap.add_argument("--keep", type=lambda s: [float(m) for m in s.split(",")], default=[], help="also keep her as she was after these minutes, like 1,5,15 (0 is before she learned anything)")
    ap.add_argument("--study", type=float, default=0, help="extra minutes going over the exam, after it has been graded")
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--resume", help="nyx/brain.bin or a build folder: keep teaching that Nyx instead of starting from random numbers")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    torch.manual_seed(a.seed)
    began = time.time()
    data.outside(a.questions)

    with Pool(4) as pool:
        words = [] if a.resume else [t for part in pool.map(texts, [(a.seed * 1000 + i, 25_000, a.questions) for i in range(4)]) for t in part]
        teacher = data.load()
        chars = sorted(set("".join(words)) | {chr(c) for c in range(32, 127)} | set("".join(l for _, l in teacher.sheet)))
        base = len(data.SPECIAL) + len(teacher.names) + len(chars)
        if a.resume:
            t, weights = earlier(Path(a.resume))
            swapped = [f"{old} is now {new}" for old, new in zip(t["topics"], teacher.names) if old != new]  # a topic can be swapped for another one in the same place
            added = teacher.names[len(t["topics"]):]  # and new ones can be added at the end of lessons.txt
            assert len(t["topics"]) <= len(teacher.names) and len(swapped) <= 3, "the topics changed too much, so she has to start again: leave out --resume"
            print(*swapped, *(f"new: {name}" for name in added), sep="\n", flush=True)
            first, at, words_of = len(t["special"]), len(t["special"]) + len(t["topics"]), weights["embed.weight"]
            fresh = words_of[first:at].mean(0) + 0.02 * torch.randn(len(added), words_of.shape[1])  # a new topic starts out as an average one
            weights["embed.weight"] = torch.cat([words_of[:at], fresh, words_of[at:]])
            tok = Tokens(t["special"], teacher.names, t["chars"], [tuple(m) for m in t["merges"]])
        else:
            tok = Tokens(data.SPECIAL, teacher.names, chars, learn_merges(words, a.vocab - base))
        (out / "tokens.json").write_text(json.dumps({"special": tok.special, "topics": tok.topics, "chars": tok.chars, "merges": tok.merges}))
        short, whole = (Pile(pool.map(make, [(a.seed * 1000 + base + i, n // 16, a.questions, tok, full, False) for i in range(16)])) for base, n, full in [(100, a.short, False), (200, a.whole, True)])
    for name, pile in (("short", short), ("whole", whole)):
        lengths = pile.ends - pile.starts
        print(f"{name}: {len(lengths):,} examples, mean length {lengths.mean():.0f}, longest {lengths.max()}", flush=True)
    print(f"vocab {len(tok)}, ready in {time.time() - began:.0f}s", flush=True)

    context = int(max(320, lengths.max()))
    model = Nyx(len(tok), a.dim, a.layers, a.heads, a.hidden, context, a.drop)
    if a.resume:
        model.load_state_dict(weights)
    print(f"{sum(p.numel() for p in model.parameters()):,} parameters", flush=True)
    decay = [p for p in model.parameters() if p.dim() == 2]
    plain = [p for p in model.parameters() if p.dim() < 2]
    opt = torch.optim.AdamW([{"params": decay, "weight_decay": 0.05}, {"params": plain, "weight_decay": 0.0}], lr=a.lr, betas=(0.9, 0.98))
    learn(model, tok, opt, short, whole, a.minutes, a.lr, a, context, out / "nyx.pt")
    score, steps, wrong = exam(model, tok)
    print(f"GRADED practice topics {100 * score:.1f}%  thinking {100 * steps:.1f}%", flush=True)
    for w in wrong:
        print("  wrong:", *w)

    if a.study:
        print("now she goes over the exam papers", flush=True)
        with Pool(4) as pool:
            short, whole = (Pile(pool.map(make, [(a.seed * 1000 + base + i, n // 16, a.questions, tok, full, True) for i in range(16)])) for base, n, full in [(500, a.short // 2, False), (600, a.whole // 2, True)])
        learn(model, tok, opt, short, whole, a.study, a.lr / 5, a, context, out / "nyx-studied.pt")
    print("DONE", flush=True)


def learn(model, tok, opt, short, whole, minutes, top, a, context, file):
    slow = {k: v.detach().clone() for k, v in model.state_dict().items()}  # a running average of the weights: steadier than the last step
    start, step, seen, losses, looked = time.time(), 0, 0, [], time.time()
    rng = np.random.default_rng(a.seed)
    turns = short.batches(a.tokens, rng, context, 0.06, tok.id["<unk>"]), whole.batches(a.tokens, rng, context)  # two short, one whole, two short...
    keep = sorted(a.keep) if file.name == "nyx.pt" else []
    while (part := (time.time() - start) / (minutes * 60)) < 1:
        while keep and time.time() - start >= keep[0] * 60:
            torch.save({"shape": model.shape, "weights": slow}, file.with_name(f"after-{keep.pop(0):g}.pt"))
        ids, worth = next(turns[step % 3 == 2])
        for g in opt.param_groups:
            g["lr"] = top * min(1, (step + 1) / 200) * (0.02 + 0.98 * 0.5 * (1 + math.cos(math.pi * part)))
        with torch.autocast("cpu", torch.bfloat16):
            hidden = model(ids[:, :-1])  # the processor has special circuits for this number format
        target, w = ids[:, 1:], worth[:, 1:]
        care = w > 0  # only score the places that count: far less work than the whole page
        loss = F.cross_entropy(model.logits(hidden[care].float()), target[care], reduction="none")
        loss = (loss * w[care]).sum() / w[care].sum()
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        step += 1
        seen += ids.numel()
        losses.append(loss.item())
        with torch.no_grad():
            hold = min(0.999, step / (step + 50))
            for k, v in model.state_dict().items():
                slow[k].lerp_(v, 1 - hold)
        if step % 50 == 0 and (time.time() - looked > 120 or step == 50):
            looked = time.time()
            now = {k: v.detach().clone() for k, v in model.state_dict().items()}
            model.load_state_dict(slow)
            score, steps, _ = exam(model, tok)
            model.load_state_dict(now)
            torch.save({"shape": model.shape, "weights": slow}, file)
            print(f"step {step}  {100 * part:.0f}%  loss: topic {np.mean([l for i, l in enumerate(losses) if i % 3 != 2][-40:]):.3f} answer {np.mean([l for i, l in enumerate(losses) if i % 3 == 2][-20:]):.3f}  practice topics {100 * score:.1f}%  thinking {100 * steps:.1f}%  {seen / (time.time() - start):,.0f} tok/s", flush=True)
    model.load_state_dict(slow)
    torch.save({"shape": model.shape, "weights": slow}, file)
    print(f"{file.name}: {step} steps, {seen:,} tokens", flush=True)
    return slow


if __name__ == "__main__":
    main()
