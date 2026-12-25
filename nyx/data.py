"""Turns the fact sheet and the lessons into examples Nyx can learn from.

One example looks like this (<...> are single special tokens):

    <prev> hi <q> whats her cgpa <look> cgpa <facts> <f> Her CGPA is 9 (...). <say> Her CGPA is 9 (...). <end>

She reads the question, picks a topic, is handed the matching fact lines, and writes the answer from them.
In training the numbers and some words in those lines are often swapped at random, so the only way to be
right is to read them. That is why editing fact-sheet.md changes her answers without training again.
"""
import csv
import json
import random
import re
import unicodedata
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
SPECIAL = ["<pad>", "<unk>", "<prev>", "<q>", "<look>", "<facts>", "<f>", "<say>", "<end>", "<link>"]
SMALL_TALK = ["hi", "howareyou", "thanks", "bye", "joke", "compliment", "insult", "ok", "human", "huh", "hindi", "nyxlife", "care"]


# ---------- reading the files ----------
def read_sheet(text):
    """[(heading, line)] for every '- ' line under a '## ' heading."""
    out, heading = [], ""
    for raw in text.splitlines():
        if raw.startswith("## "):
            heading = raw[3:].strip()
        elif raw.startswith("- ") and heading:
            out.append((heading, raw[2:].strip()))
    return out


def sentences(line):
    return re.split(r'(?<=[.?!]) (?=[A-Z"])', line)


def hide_links(line):
    return re.sub(r"https?://\S+", "<link>", line)


def parse(pattern):
    """'(a|b) c' -> nested lists: a sequence of strings and choices."""
    pos = 0

    def sequence(stop):
        nonlocal pos
        seq, text = [], ""
        while pos < len(pattern) and pattern[pos] not in stop:
            ch = pattern[pos]
            pos += 1
            if ch == "(":
                seq.append(text)
                text = ""
                options = [sequence("|)")]
                while pattern[pos] == "|":
                    pos += 1
                    options.append(sequence("|)"))
                pos += 1
                seq.append(options)
            else:
                text += ch
        seq.append(text)
        return seq

    result = sequence("")
    if pos != len(pattern):
        raise ValueError(f"unbalanced brackets: {pattern}")
    return result


def pick(seq, rng):
    return "".join(part if isinstance(part, str) else pick(rng.choice(part), rng) for part in seq)


def read_lessons(text, sheet):
    macros, families, topics, current = {}, {}, {}, None
    for number, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if m := re.match(r"(\{\w+\}) = (.*)", line):
            macros[m[1]] = f"({m[2]})"
        elif m := re.match(r"\[\[(\w+)\]\]", line):
            current = families[m[1]] = {"scenes": [new_scene()]}
        elif m := re.match(r"\[([\w:]+)\] ([^>]+?)(?: > (\S+))?(?: :: (\w+))?$", line):
            current = topics[m[1]] = {"label": m[2], "go": m[3], "family": m[4], "facts": [], "scenes": [new_scene()]}
        elif line == "--":
            current["scenes"].append(new_scene())
        else:
            key, _, value = line.partition(": ")
            if key == "fact":
                hits = [i for i, (_, fact) in enumerate(sheet) if fact.startswith(value)]
                if len(hits) != 1:
                    raise ValueError(f"lessons.txt:{number}: '{value}' starts {len(hits)} lines on the fact sheet, expected 1")
                current["facts"].append(hits[0])
            elif key == "names":
                current["names"] = f"({value})"
            elif key in ("clock", "tech"):
                current[key] = True
            elif key in ("ask", "after", "say"):
                current["scenes"][-1][key].append(value)
            else:
                raise ValueError(f"lessons.txt:{number}: don't know what '{key}' is")

    def compile_scene(scene, names):
        def full(p):
            p = p.replace("{N}", names or "")
            for _ in range(3):
                for macro, value in macros.items():
                    p = p.replace(macro, value)
            return parse(p)

        return {"ask": [full(p) for p in scene["ask"]], "after": [full(p) for p in scene["after"]], "say": scene["say"]}

    for topic in topics.values():
        own = [s for s in topic["scenes"] if s["ask"] or s["after"]]
        family = [{k: list(v) for k, v in s.items()} for s in families[topic["family"]]["scenes"]] if topic["family"] else []
        if family:
            for scene in own:
                scene["say"] = scene["say"] + family[0]["say"]
        scenes = family + own
        if topic["facts"] and not any(s["after"] for s in scenes):
            scenes = scenes + families["any"]["scenes"]
        next(s for s in scenes if s["ask"])["ask"].append(re.sub(r"[()|]", "", topic["label"].lower()))  # the button text is a way to ask, too
        topic["scenes"] = [compile_scene(s, topic.get("names")) for s in scenes]
        for scene in topic["scenes"]:
            assert scene["say"], topic["label"]
    return topics


def new_scene():
    return {"ask": [], "after": [], "say": []}


def read_tech(text):
    out = {}
    for line in text.splitlines():
        if line and not line.startswith("#"):
            name, _, others = line.partition(" = ")
            out[name] = others.split("|")
    return out


def read_exam(text):
    """[(question, right topics, earlier topic or None)]"""
    out = []
    for line in text.splitlines():
        if line and not line.startswith("#"):
            left, _, right = line.partition(" = ")
            wanted, _, earlier = left.partition(" @")
            out += [(q.strip(), wanted.split(","), earlier or None) for q in right.split(" | ")]
    return out


# ---------- how people type ----------
def clean(question):
    """Same steps as clean() in src/nyx-brain.ts. Keep the two in step."""
    q = unicodedata.normalize("NFKD", question.lower())
    q = q.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"')
    q = "".join(ch if " " <= ch <= "~" else ("" if unicodedata.combining(ch) else " ") for ch in q)
    q = re.sub(r"\s+", " ", q).strip()
    return q if len(q) <= 160 else f"{q[:50]} {q[-109:]}"  # in a long message the question is usually at the end


BEFORE = ["hey", "hi", "hello", "hey nyx", "hi nyx,", "nyx", "nyx,", "so", "ok so", "okay", "umm", "btw", "also", "and", "please", "pls", "quick question", "sorry but", "hey,", "well", "just curious,", "one question:"]
POLITE = ["can you tell me", "could you tell me", "do you know", "tell me", "i want to know", "i was wondering", "i'd like to know", "can i ask", "let me know", "please tell me", "any idea", "would you tell me", "can u tell me", "just tell me"]
AFTER = ["please", "pls", "plz", "thanks", "nyx", "btw", "exactly", "though", "lol", "in short", "bro", "then", "again", "by any chance", "if you know"]
CHAT = {"you": "u", "are": "r", "your": "ur", "please": "plz", "about": "abt", "what": "wat", "because": "bcz", "her": "hr", "and": "n", "for": "4", "to": "2", "with": "w", "projects": "projs", "project": "proj", "experience": "exp", "tell": "tel", "does": "dose", "is": "iz", "know": "kno", "the": "d", "college": "clg", "message": "msg", "people": "ppl", "who": "hu"}
KEYS = {"a": "sq", "b": "vn", "c": "xv", "d": "sf", "e": "wr", "f": "dg", "g": "fh", "h": "gj", "i": "uo", "j": "hk", "k": "jl", "l": "k", "m": "n", "n": "bm", "o": "ip", "p": "o", "q": "w", "r": "et", "s": "ad", "t": "ry", "u": "yi", "v": "cb", "w": "qe", "x": "zc", "y": "tu", "z": "x"}
FILLER = set("is are was were does do did has have had can could would will should the a an any some about tell me show give get see find know explain describe want need like please more to for on in of at with from by so just really i we it this that there look share send take let give go talk say".split())  # safe to swap for something unexpected
SKIPPABLE = set("is the a an of do does did are has have to in on for me her she about any with was i you can".split())


CHATTER = ["hi there", "i came across this site", "love the site", "nice portfolio", "i am a recruiter", "i'm a recruiter at a startup", "i work at a small company in bangalore", "i am a student from delhi", "we are a small team", "just found you on linkedin",
           "someone shared this link with me", "great work", "i was looking through the projects", "i'm a professor", "good morning", "my name is rahul", "this is so cool", "i have a question", "sorry to bother you", "we met at a meetup", "i saw her talk", "i'm building something similar",
           "we are hiring right now", "i run a tech community", "i'm new here", "thanks for making this", "hello nyx", "i'm curious", "i read the notebook", "ok one more thing"]


def as_you(q):
    """People often talk to Nyx as if she were Neha: 'what is her cgpa' -> 'what is your cgpa'."""
    if not re.search(r"\b(she|her|neha's|nehas)\b", q):
        return q
    q = re.sub(r"\b(?:her|neha's|nehas)\b(?= \w)", "your", q)
    q = re.sub(r"\b(?:she|her|neha sharma|neha)\b", "you", q)
    for a, b in (("does you", "do you"), ("is you", "are you"), ("has you", "have you"), ("was you", "were you"), ("you is", "you are"), ("you has", "you have"), ("you does", "you do")):
        q = q.replace(a, b)
    return q


def typo(word, rng):
    if len(word) < 4 or not word.isalpha():
        return word
    i = rng.randrange(1, len(word))
    kind = rng.random()
    if kind < 0.3:
        return word[:i] + word[i + 1:]
    if kind < 0.5:
        return word[:i] + word[i] + word[i:]
    if kind < 0.75 and i + 1 < len(word):
        return word[:i] + word[i + 1] + word[i] + word[i + 2:]
    return word[:i] + rng.choice(KEYS[word[i]] if word[i] in KEYS else word[i]) + word[i + 1:]


def messy(question, rng, wrap=True):
    q = question.strip()
    if wrap:
        if rng.random() < 0.12 and len(q.split()) > 2:
            q = rng.choice(POLITE) + " " + q
        if rng.random() < 0.13:
            q = rng.choice(BEFORE) + " " + q
        if rng.random() < 0.07:
            q = q + " " + rng.choice(AFTER)
    if rng.random() < 0.15 and (m := re.fullmatch(r"(.*?)\b(?:her|neha's|nehas) ([a-z][\w -]{2,30})", q)):
        q = f"{m[1]}{m[2]} of {rng.choice(['neha', 'neha', 'neha sharma', 'her'])}"  # "her cgpa" -> "cgpa of neha"
    words = q.split()
    if rng.random() < 0.10 and len(words) > 3:
        drop = [i for i, w in enumerate(words) if w in SKIPPABLE]
        for i in sorted(rng.sample(drop, min(len(drop), rng.choice([1, 1, 2]))), reverse=True):
            words.pop(i)
    if rng.random() < 0.10:
        words = [CHAT[w] if w in CHAT and rng.random() < 0.6 else w for w in words]
    if rng.random() < 0.22:
        for _ in range(rng.choice([1, 1, 1, 2])):
            i = rng.randrange(len(words)) if words else 0
            if words:
                words[i] = typo(words[i], rng)
    q = " ".join(words)
    if rng.random() < 0.25:
        q = q.replace("'", "")
    end = rng.random()
    if end < 0.42:
        q += "?"
    elif end < 0.46:
        q += rng.choice(["??", "!", ".", "...", " ?"])
    return clean(q)


# ---------- answers ----------
def shuffle_facts(lines, rng, words):
    """Swap numbers and a few words, the same way everywhere, so copying is the only thing that works."""
    if rng.random() < 0.45:
        lines = [re.sub(r"\d", lambda m: str(rng.randrange(1, 10)), l) for l in lines]
    if rng.random() < 0.3:
        name = "".join(rng.choice(words) for _ in range(2)) + rng.choice(["", ".", "_"]) + rng.choice(words)
        lines = [re.sub(r"[\w.]+@[\w.]*\w", f"{name}@{rng.choice(['gmail.com', 'outlook.com', 'proton.me', 'nmiet.edu.in'])}", l) for l in lines]
    if rng.random() < 0.25:
        out = []
        for l in lines:
            parts = l.split(" ")
            for _ in range(rng.choice([1, 2, 3])):
                i = rng.randrange(len(parts))
                m = re.fullmatch(r"([a-z]{3,})([,.;:?]?)", parts[i])
                if m:
                    parts[i] = rng.choice(words) + m[2]
            out.append(" ".join(parts))
        lines = out
    return lines


def fill(template, lines, extra=""):
    def swap(m):
        key = m[1]
        if key in ("clock", "tech"):
            return extra
        n, _, part = key.partition(".")
        line = lines[int(n) - 1]
        if not part:
            return line
        s = sentences(line)
        return " ".join(s[int(part[:-1]) - 1:]) if part.endswith("+") else s[min(int(part), len(s)) - 1]

    return re.sub(r"\s+", " ", re.sub(r"\{([\w.+]+)\}", swap, template)).strip()


class Teacher:
    WEIGHTS = {"unknown": 11, "offtopic": 14, "inject": 3, "private": 3, "skills": 3.5, "about": 2, "projects": 1.6, "research": 1.5, "hire": 1.6, "internships": 1.8, "email": 1.6,
               "college": 1.4, "where": 1.5, "nyxknows": 1.5, "nyxbrain": 1.3, "ok": 1.2, "huh": 1.4, "hindi": 1.2, "nyxemail": 1.3, "collab": 1.3, "talks": 1.2, "writing": 1.2, "others": 1.3, "bestproject": 1.2}
    YOURS = {"college", "gradyear", "cgpa", "diploma", "focus", "internships", "projects", "bestproject", "research", "certs", "skills", "writing", "email", "github", "linkedin", "x", "socials", "resume", "talks", "community", "oss", "now", "hire", "collab", "book"}
    # When she practises whole answers, the long and fiddly ones come up most.
    ANSWERS = {"skills": 9, "hire": 5, "about": 3, "where": 3, "talks": 3, "community": 3, "servingprojects": 3, "secprojects": 2.5, "mlopsprojects": 2.5, "oss": 2.5, "now": 2.5, "projects": 2, "research": 2, "bestproject": 2, "k8sprojects": 2, "certs": 2, "collab": 2, "email": 2, "reportbug": 2}
    MIXED = {"college", "where", "email", "compliment", "insult"}  # topics whose answer depends on which part was asked
    SHORT = ["college", "gradyear", "cgpa", "diploma", "focus", "internships", "where", "personality", "certs", "skills", "email", "github", "linkedin", "book", "writing", "resume", "x", "siteprivacy", "sitetech"]

    def __init__(self, sheet_text, lessons_text, tech_text, banned=(), outside=None, study=(), real=None):
        self.sheet = [(h, hide_links(l)) for h, l in read_sheet(sheet_text)]
        self.topics = read_lessons(lessons_text, self.sheet)
        self.tech = read_tech(tech_text)
        self.banned = {re.sub(r"[^a-z0-9]+", " ", clean(q)).strip() for q in banned}
        self.outside = outside or {}
        self.study = list(study)
        self.real = real or {}
        self.words = sorted({w for _, l in self.sheet for w in re.findall(r"\b[a-z]{3,}\b", l)})
        self.names = list(self.topics)
        self.weights = [self.WEIGHTS.get(t, 0.8 if ":" in t or t in SMALL_TALK else 1.0) for t in self.names]
        self.answer_weights = [self.ANSWERS.get(t, 1.0) if self.topics[t]["facts"] else 0.3 for t in self.names]
        # Things from other people's questions ("samurai sword", "tire pressure") that have nothing to do with Neha.
        mine = {w for l in lessons_text.lower().splitlines() if not l.startswith(("#", "ask: (the largest")) for w in re.findall(r"[a-z]{3,}", l)}
        ends = (re.sub(r"[^a-z ]", "", q.lower()).split() for q in self.outside.get("offtopic", ()))
        self.things = sorted({t for w in ends for n in (1, 2) if len(w) > 3 for t in [" ".join(w[-n:])] if len(w[-1]) > 3 and w[-1] not in mine})
        self.odd = sorted({w for q in self.outside.get("offtopic", ()) for w in re.findall(r"[a-z]{4,}", q.lower())} - mine)
        self.studies = [t for t in self.names if t.startswith(("p:", "r:")) and t != "p:pod"]
        self.followers = [s["after"] for t in self.topics.values() for s in t["scenes"] if s["after"]]

    def tech_question(self, pattern, rng):
        asked = []

        def one(_):
            name = rng.choice(list(self.tech)[:12] if rng.random() < 0.4 else list(self.tech))
            asked.append(name)
            return rng.choice(self.tech[name])

        return re.sub(r"\{tech\}", one, pick(pattern, rng)), asked

    def stack(self, rng):
        if rng.random() < 0.5:
            return self.sheet[self.topics["skills"]["facts"][0]][1]
        some = rng.sample(list(self.tech), rng.randrange(4, 14))
        return "Her stack: " + ", ".join(some[:-1]) + " and " + some[-1] + "."

    def extra(self, topic, asked, lines, rng):
        """The two things Nyx's code works out for her: the time in India, and whether a tool is on the list."""
        if self.topics[topic].get("clock"):
            return f"It's {rng.randrange(24)}:{rng.randrange(60):02d} for her right now."
        if asked:
            have = lines[0].lower().replace("her stack: ", "").rstrip(".").replace(" and ", ", ").split(", ")
            return " ".join(f"{t} is on her list." if t.lower() in have else f"{t} isn't on her list." for t in dict.fromkeys(asked))
        return ""

    def single(self, topic, rng, follow=None, real=False):
        """-> question, fact lines, answer"""
        t = self.topics[topic]
        kind = "after" if follow else "ask"
        scenes = [s for s in t["scenes"] if s[kind]]
        if real:
            scene, question, asked = scenes[-1 if t.get("tech") else 0], rng.choice(self.real[topic]), []
        else:
            scene = rng.choices(scenes, [len(s[kind]) for s in scenes])[0]
            pattern = rng.choice(scene[kind])
            question, asked = self.tech_question(pattern, rng) if t.get("tech") else (pick(pattern, rng), [])
        lines = [self.sheet[i][1] for i in t["facts"]]
        if t.get("tech"):
            lines = [self.stack(rng)]
        lines = shuffle_facts(lines, rng, self.words)
        extra = self.extra(topic, asked, lines, rng)
        answer = fill(rng.choice(scene["say"]), lines, extra)
        return question, ([extra] if extra else []) + lines, answer

    def example(self, rng, whole=False):
        while True:
            topics, prev, wrap = [], None, True
            kind = rng.random()
            if self.study and rng.random() < 0.15:  # after the exam: going over the paper
                q, right, prev = rng.choice(self.study)
                topics = right[:1]
                _, lines, a = self.single(topics[0], rng, follow=bool(prev))
                if self.topics[topics[0]].get("tech"):
                    continue  # which tool is on the list is worked out by code, so there is nothing to memorise
                return {"prev": prev or (rng.choice(self.names) if rng.random() < 0.5 else None), "q": messy(q, rng, False), "topics": topics, "facts": lines, "say": a}
            if kind < 0.07:  # two things at once
                if rng.random() < 0.3:
                    topics = rng.sample(self.studies, 2)
                    names = [pick(parse(self.names_of(t)), rng) for t in topics]
                    q = rng.choice(["{} vs {}", "compare {} and {}", "difference between {} and {}", "tell me about {} and {}", "{} and {}", "{} or {}", "what are {} and {}", "how do {} and {} differ", "explain {} and {}"]).format(*names)
                    lines = [shuffle_facts([self.sheet[self.topics[t]["facts"][0]][1]], rng, self.words)[0] for t in topics]
                    a = " ".join(sentences(l)[0] for l in lines)
                else:
                    topics = rng.sample(self.SHORT, 2)
                    parts = [self.single(t, rng) for t in topics]
                    q = rng.choice([" and ", " and ", " and also ", ", ", " & ", "? and ", "? ", " plus ", " also "]).join(p[0] for p in parts)
                    lines, a = parts[0][1] + parts[1][1], parts[0][2] + " " + parts[1][2]
            elif kind < 0.17:  # a follow-up
                topic = rng.choice([t for t in self.names if any(s["after"] for s in self.topics[t]["scenes"])])
                if rng.random() < 0.12:  # "tell me more" out of nowhere
                    prev = rng.choice([None] + SMALL_TALK)
                    q, lines, a = self.single("nyxknows", rng)
                    q = pick(rng.choice(rng.choice(self.followers)), rng)
                    topics = ["nyxknows"]
                else:
                    prev = topic
                    topics = [topic]
                    q, lines, a = self.single(topic, rng, follow=True)
                wrap = False
            else:
                topic = rng.choices(self.names, self.answer_weights if whole else self.weights)[0]
                topics = [topic]
                q, lines, a = self.single(topic, rng, real=topic in self.real and rng.random() < 0.45 and not (whole and topic in self.MIXED))
                if topic == "offtopic" and rng.random() < 0.2:
                    q = rng.choice(["tell me about {}", "tell me about the {}", "what is {}", "who is {}", "where is the {}", "how much for a {}", "how long should a {} be", "what year was the {} built", "is {} safe", "explain {}", "who invented {}", "when did the {} start",
                                    "why is {} important", "{}", "does {} have {}", "how does {} work", "show me {}", "what did {} find", "{} project", "is {} real", "who won the {}", "what's the best {}", "{} vs {}", "can {} do that", "i need a {}", "what are {}", "where can i find {}"])
                    q = re.sub(r"\{\}", lambda _: rng.choice(self.things), q)
                elif topic == "unknown" and rng.random() < 0.15:
                    q = rng.choice(["does she like {}", "what's her favourite {}", "does neha have a {}", "is she good at {}", "has she tried {}", "what does she think of {}", "how many {} does she have", "does neha want {}", "is neha into {}", "when did she get her {}", "where is her {}", "tell me about her {}", "why does she need {}"]).format(rng.choice(self.things))
                elif topic in self.outside and rng.random() < 0.6:
                    q, wrap = rng.choice(self.outside[topic]), False
                elif rng.random() < 0.15 and len(q.split()) > 2:
                    q = self.with_odd_word(q, rng)
                elif topic in self.YOURS and rng.random() < 0.12:
                    q = as_you(q)
                if rng.random() < 0.06:
                    q, wrap = rng.choice(CHATTER) + rng.choice([". ", ". ", ", ", "! ", " and "]) + q, False
            if prev is None and kind >= 0.17 and rng.random() < 0.55:
                prev = rng.choice(self.names)
            q = messy(q, rng, wrap)
            if q and re.sub(r"[^a-z0-9]+", " ", q).strip() not in self.banned:
                return {"prev": prev, "q": q, "topics": topics, "facts": lines, "say": a}

    def with_odd_word(self, q, rng):
        """'can i see her projects' -> 'can i browse her projects': one word she hasn't met in that place."""
        words = q.split()
        swap = [i for i, w in enumerate(words) if w in FILLER]
        if swap and rng.random() < 0.6:
            words[rng.choice(swap)] = rng.choice(self.odd)
        elif len(words) > 1:
            words.insert(rng.randrange(len(words) + 1), rng.choice(self.odd))
        return " ".join(words)

    def names_of(self, topic):
        return {"p:pod": "pod/neha"}.get(topic) or self._names[topic]


def load(outside=None, study=False):
    """study=False: no exam question is in her lessons. study=True: the practice and final papers are, once graded. The fresh one never is."""
    lessons = (HERE / "lessons.txt").read_text(encoding="utf8")
    paper = {name: read_exam((HERE / f"exam/{name}.txt").read_text(encoding="utf8")) for name in ("practice", "final", "fresh")}
    done, never = paper["practice"] + paper["final"], paper["fresh"]
    real = {}
    for q, (topic, *_), _ in read_exam((HERE / "questions.txt").read_text(encoding="utf8")):
        real.setdefault(topic, []).append(q)
    teacher = Teacher((HERE / "fact-sheet.md").read_text(encoding="utf8"), lessons, (HERE / "tech.txt").read_text(encoding="utf8"),
                      [q for q, _, _ in never + ([] if study else done)], outside, done if study else (), real)
    teacher._names = {m[1]: f"({m[2]})" for m in re.finditer(r"^\[([\w:]+)\].*\nnames: (.*)$", lessons, re.M)}
    return teacher


SOURCES = {
    # Questions written by other people, so Nyx meets the world outside her fact sheet. All three allow reuse with credit.
    "clinc.json": "https://raw.githubusercontent.com/clinc/oos-eval/master/data/data_full.json",  # CLINC150, CC BY 3.0
    "hwu.csv": "https://raw.githubusercontent.com/xliuhw/NLU-Evaluation-Data/master/AnnotatedData/NLU-Data-Home-Domain-Annotated-All.csv",  # HWU64, CC BY 4.0
    "banking.csv": "https://raw.githubusercontent.com/PolyAI-LDN/task-specific-datasets/master/banking_data/train.csv",  # Banking77, CC BY 4.0
}
SKIP = {"schedule_meeting", "meeting_schedule", "who_do_you_work_for", "change_ai_name", "user_name", "change_user_name", "change_language", "change_accent", "change_speed", "whisper_mode", "cancel", "timezone", "time",
        "text", "make_call", "reset_settings", "calendar", "datetime", "email", "calendar_update"}
SORT = {"greeting": "hi", "goodbye": "bye", "thank_you": "thanks", "tell_joke": "joke", "fun_fact": "joke", "are_you_a_bot": "human", "what_is_your_name": "nyx", "who_made_you": "nyxbrain", "what_can_i_ask_you": "nyxknows",
        "how_old_are_you": "nyxlife", "where_are_you_from": "nyxlife", "what_are_your_hobbies": "nyxlife", "do_you_have_pets": "nyxlife", "yes": "ok", "no": "ok", "maybe": "ok", "repeat": "huh",
        "general/praise": "compliment", "general/negate": "insult", "general/explain": "huh", "general/repeat": "huh", "general/affirm": "ok", "general/confirm": "ok", "general/dontcare": "ok", "general/commandstop": "ok",
        "general/joke": "joke", "general/greet": "hi"}


def outside(folder):
    """{topic: [questions]} from the three public sets, downloaded once."""
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    for name, url in SOURCES.items():
        if not (folder / name).exists():
            print("downloading", name, flush=True)
            urllib.request.urlretrieve(url, folder / name)
    rows = []
    clinc = json.loads((folder / "clinc.json").read_text())
    rows += [(q, intent, intent) for q, intent in clinc["train"] + clinc["oos_train"]]
    with open(folder / "hwu.csv", encoding="utf8", errors="replace") as f:
        rows += [(r["answer"], r["scenario"], f"{r['scenario']}/{r['intent']}") for r in csv.DictReader(f, delimiter=";")]
    with open(folder / "banking.csv", encoding="utf8") as f:
        rows += [(r["text"], "banking", "banking") for i, r in enumerate(csv.DictReader(f)) if i % 4 == 0]
    out = {}
    for q, group, intent in rows:
        if q and group not in SKIP and not re.search(r"\bneha\b", q.lower()):
            out.setdefault(SORT.get(intent, "offtopic"), []).append(q)
    return {k: sorted(set(v)) for k, v in out.items()}


if __name__ == "__main__":
    import sys

    teacher = load(outside(sys.argv[1]) if len(sys.argv) > 1 else None)
    rng = random.Random(7)
    print(len(teacher.topics), "topics,", len(teacher.sheet), "facts,", len(teacher.tech), "tools")
    used = {i for t in teacher.topics.values() for i in t["facts"]}
    print("facts no lesson uses:", [l[:60] for i, (h, l) in enumerate(teacher.sheet) if i not in used and "rules" not in h])
    for _ in range(int(sys.argv[2]) if len(sys.argv) > 2 else 40):
        e = teacher.example(rng)
        print(f"{e['prev'] or '-':>12} | {e['q']}  ->  {','.join(e['topics'])}  ->  {e['say'][:170]}")
