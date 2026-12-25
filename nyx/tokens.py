"""Nyx's own tokenizer: byte-pair encoding, learned from her lessons and nothing else."""
import re
from collections import Counter, defaultdict

# A word, one digit, or one symbol, each with the space before it. Digits never join up, so she copies numbers one digit at a time.
PIECES = re.compile(r" ?[A-Za-z]+| ?[0-9]| ?[^\sA-Za-z0-9]|\s")


def learn_merges(texts, count):
    words = Counter(p for t in texts for p in PIECES.findall(t))
    split = {w: list(w) for w in words}
    pairs, where = Counter(), defaultdict(set)
    for w, parts in split.items():
        for pair in zip(parts, parts[1:]):
            pairs[pair] += words[w]
            where[pair].add(w)
    merges = []
    while len(merges) < count and pairs:
        best = max(pairs, key=lambda p: (pairs[p], p))
        if pairs[best] < 2:
            break
        merges.append(best)
        for w in list(where[best]):
            parts, n = split[w], words[w]
            for pair in zip(parts, parts[1:]):
                pairs[pair] -= n
                where[pair].discard(w)
            split[w] = parts = join(parts, best)
            for pair in zip(parts, parts[1:]):
                pairs[pair] += n
                where[pair].add(w)
        del pairs[best]
    return merges


def join(parts, pair):
    out, i = [], 0
    while i < len(parts):
        if i + 1 < len(parts) and (parts[i], parts[i + 1]) == pair:
            out.append(parts[i] + parts[i + 1])
            i += 2
        else:
            out.append(parts[i])
            i += 1
    return out


class Tokens:
    def __init__(self, special, topics, chars, merges):
        self.special, self.topics, self.chars, self.merges = special, topics, chars, merges
        self.list = special + [f"[{t}]" for t in topics] + chars + [a + b for a, b in merges]
        base = len(special) + len(topics)
        self.first_text = base
        self.id = {t: i for i, t in enumerate(self.list[:base])}
        self.text_id = {}
        for i, t in enumerate(self.list[base:], base):
            self.text_id.setdefault(t, i)
        self.rank = {tuple(m): i for i, m in enumerate(merges)}
        self.cache = {}

    def __len__(self):
        return len(self.list)

    def topic(self, name):
        return self.id[f"[{name}]"]

    def encode(self, text):
        out = []
        for i, part in enumerate(text.split("<link>")):
            if i:
                out.append(self.id["<link>"])
            for piece in PIECES.findall(part):
                ids = self.cache.get(piece)
                if ids is None:
                    parts = list(piece)
                    while len(parts) > 1:
                        pair = min(zip(parts, parts[1:]), key=lambda p: self.rank.get(p, 1 << 30))
                        if pair not in self.rank:
                            break
                        parts = join(parts, pair)
                    ids = self.cache[piece] = [self.text_id.get(p, self.id["<unk>"]) for p in parts]
                out += ids
        return out

    def decode(self, ids):
        return "".join(self.list[i] for i in ids)
