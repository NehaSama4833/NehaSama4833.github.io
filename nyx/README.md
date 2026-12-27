# Nyx's brain

Nyx is the robot on [pod/neha](https://nehavoc.dev). Click her and ask something about Neha, or [look inside her head](https://nehavoc.dev/projects/nyx/) while she thinks. Her brain is a language model with about one million weights, trained from random numbers on ordinary 4-core CPUs. Her first three versions took about two and a half hours in total, v4 almost two more. It runs inside the visitor's browser, so nothing anyone types is sent anywhere.

She is not trying to be ChatGPT. She has one job: answer questions about Neha **without making anything up**.

## How she answers

```
"whats her cgpa"  ->  topic: cgpa (99% sure)  ->  reads that line of fact-sheet.md  ->  "Her CGPA is 9 (as of her second year)."
```

1. Her own tokenizer cuts the question into pieces.
2. The model picks one of 109 topics, or two if the question asks two things. Or it sees that this one needs thinking (next section). If it is less than 65% sure, she asks back and offers her best guesses.
3. The site's code hands her that topic's lines from the fact sheet. It also works out two things for her: the time in India, and whether a tool someone asked about is in Neha's stack.
4. The model writes the answer from those lines, one piece at a time.

## When she has to think

Some answers aren't written on the sheet. "How long until she graduates?" changes every month, and no sheet can cover every job ad. For those she makes a plan, and normal code does the maths:

```
"we need python, kubernetes and go"  ->  plan: check a job  ->  looks up all three  ->  "2 of 3 are on her list: Python and Kubernetes. Go isn't."
```

| She can | Try |
| --- | --- |
| Check a job against the sheet, one requirement at a time | paste the whole job ad |
| Work out how long until something, or what comes first | "how long until she graduates?" |
| Turn a time into Neha's, summer time included | "9am in New York" |
| Count projects by kind | "which kind of project does she do the most?" |
| Do sums with a result | "what percentage of the attacks did flowguard stop?" |
| Check if a model fits on a GPU | "can I run a 7B on 8 GB?" |

Her brain makes the plan, because messy questions are what a language model is good at. `nyx-steps.ts` does the sums, because a million weights can't do maths you should trust. Every step is shown under the answer, so anyone can check her. What the sheet doesn't say, like pay, she leaves to Neha.

The GPU check is `nyx-gpu.ts`: weights times bytes, the part that [kakunin](https://github.com/NehaSama4833/kakunin-) found to be exact, plus 20% for the chat. That 20% is a rule of thumb, and kakunin measured that real memory use can be a lot higher. The card sizes are in `gpus.txt`.

## What keeps her honest

- **Digits are locked.** While she writes, she can only pick a digit if it follows the same words on the fact sheet.
- **Every sentence is checked.** It must be word for word from the fact sheet, or one she was taught for that topic in `lessons.txt`. (That last part is new in v3. v2 sometimes mixed up her small talk, and the gate didn't look for it.) She can't repeat herself either, and a question about two things has to get the main fact about each. If an answer fails, visitors get the fact-sheet lines instead.
- **Some questions have one right answer.** "Is my chat used to train you?" always gets the line that says no, because v4 kept describing her training data instead. That's the `must:` line in `lessons.txt`.
- **She reads, she doesn't memorise.** In training, the numbers and some of the words on the sheet kept being swapped at random, so copying what's in front of her was the only thing that worked. That's why editing the sheet changes her answers without training again.
- **Trick messages have nothing to grab.** She has no hidden instructions to leak, and she can't write a sentence that isn't on the sheet or in her lessons.

`tests/nyx-brain.test.ts` checks all of this before every deploy.

## How well she does

Graded with the exact code visitors run. A wrong topic means she gave a true answer to a different question. For a question that needs thinking, right means the right plan and the right answer.

| Test | Right | Asked back | Wrong topic |
| --- | --- | --- | --- |
| Sealed final exam, first sitting (255 questions) | 89.0% | 5.5% | 5.5% |
| The same exam after more lessons, taken by a copy that never studied it | 91.4% | 3.5% | 5.1% |
| Fresh paper, v1 (228 questions, at most 20 of which came up word for word in training) | 89.0% | 2.6% | 8.3% |
| The same fresh paper, v2 | 87.3% | 5.3% | 7.5% |
| The same fresh paper, v3 (none of it in her lessons) | 88.6% | 4.4% | 7.0% |
| The same fresh paper, v4 (none of it in her lessons either) | 86.4% | 6.6% | 7.0% |
| Thinking in steps, v3 (101 questions she never saw) | 93.1% | 3.0% | 4.0% |
| Thinking in steps, v4 (the same ones and 24 about GPUs) | 94.4% | 0.8% | 4.8% |
| About herself, v3 (79 questions, the first ones asked by people on X) | 13.9% | 34.2% | 51.9% |
| About herself, v4 (she never studied them) | 86.1% | 11.4% | 2.5% |

v4 is 5 questions behind v3 on the fresh paper. It gives no more wrong answers, but it asks back more often. A gap like that is luck 1 time in 6, so the gate let it through.

- **Strangers:** of 2,200 questions by other people that have nothing to do with Neha ([Natural Questions](https://github.com/google-research-datasets/natural-questions) and the held-out part of CLINC150), she turned down or asked back on 96%. For the other 4% she offered a fact about Neha that had nothing to do with it.
- **Two questions in one:** 224 of 224 answers to things like "diploma and email", asked in the middle of a chat, had the main fact about both.
- **Nothing invented:** a separate check of 1145 answers found no sentence and no number that wasn't on the fact sheet, in her lessons for that topic, or in the steps she shows.
- **Speed:** about 500 tokens a second and 0.15 seconds per answer on a cloud CPU. Not measured on a real phone yet.

She was taught in nine sessions. The first five: from scratch (40 minutes), with naturally worded questions (25), with unfamiliar words mixed in (18), once more when Neha's open source work changed (16), and then how to think in steps (about 50, in three rounds with better lessons each time). Each session ended with a few minutes going over papers that had already been graded. v1 was the average of sessions two and three. v2 was four parts session four and one part v1. v3 is two parts the end of session five and one part the moment before she went over the old papers.

The other four (27 minutes each) made v4: how she was made, twice, because my first lessons had words missing in them. Then again with the lessons repaired, and then the GPU check. It is mixed like v3. I also tried blending it with v3: a bit better about Neha (87.7%), a lot worse about herself (62.0%), so it stayed out.

When the facts changed, the exam answers about them changed too (two questions on the fresh paper). All versions above are graded with the current answers. When facts leave the sheet for good, the questions about them leave the papers, too (3 on the fresh paper and 15 on the one for thinking in steps), and every version is scored on what is left. Only the sealed final is shown as it was on the day.

## Changing what she says

| You want to | Do this | Train again? |
| --- | --- | --- |
| Correct a fact | Edit the line in `fact-sheet.md` | No |
| Remove a fact | Delete the line. She'll say it's not on her sheet | No |
| Give a topic one more fact | Add the line, add a `fact:` line to its block in `lessons.txt`, run `python nyx/facts.py` | No. She quotes it word for word until her next training |
| Add a new topic | Add the lines, then a block at the end of `lessons.txt` | Yes, `--resume` works |
| Swap one topic for another | Put the new block where the old one was | Yes, `--resume` works |
| Change her wording | Edit the `say:` lines in `lessons.txt` | Yes |

```bash
pip install torch numpy
python nyx/train.py --resume nyx/brain.bin --minutes 20 --study 6   # teach her more, new topics included
python nyx/export.py nyx/build                                      # writes nyx/brain.bin
npm test
npm run exam                                                        # questions she never studied, with the code visitors run
```

## Releasing a new version

`versions.json` is her registry: every version with its answers to the fresh paper, question by question. A new brain only goes live through the gate:

```bash
node nyx/gate.ts --release v4 "what changed"   # grades nyx/brain.bin, takes a few minutes
```

It has to pass four checks:

1. **Nothing made up** in any answer on all four papers.
2. **At least 80% right** on the fresh paper, which she never studies.
3. **At least 80% right when she has to think, and about herself**, on papers she never studies either. When she thinks, the plan and the answer both have to be right.
4. **Not worse than the live version, beyond luck.** Both answer the same questions. If neither is really worse, the questions they disagree on should split like coin flips, so the gate only blocks when the odds of that are under 5%. "The higher score wins" would block good versions half the time: [regress](https://github.com/NehaSama4833/regress) measured that comparing against a single run falsely flags 47% of clean retrains.

`npm test` checks before every deploy that `brain.bin` is the version that passed, and marks some of the recorded answers again. New facts don't make a new version: what she learned stays the same, and every answer is still checked against the fact sheet.

## What she learned from

- `lessons.txt`: patterns for how people ask about each topic, and what she may say. `questions.txt`: 1,911 more questions in natural wording. `data.py` turns both into about 760,000 examples per session, with typos, chat spelling, unfamiliar words, follow-ups and two questions at once.
- Questions written by other people, so she knows what is *not* about Neha: [CLINC150](https://github.com/clinc/oos-eval) (CC BY 3.0), [HWU64](https://github.com/xliuhw/NLU-Evaluation-Data) (CC BY 4.0) and [Banking77](https://github.com/PolyAI-LDN/task-specific-datasets) (CC BY 4.0). They are downloaded for training and not stored here.

No pretrained weights and no other model's answers were used in training. The lessons and exams were written with help from an AI assistant.

## Honest limits

- The exams were written by the same hand as the lessons. Real visitors will be harder, and what they ask is the best thing to teach her next.
- She only knows this fact sheet, only speaks English, and only remembers the last topic.
- She thinks in the six kinds of steps above and no others. Everything else she picks and combines from sentences, and she can't rephrase a fact in a new way.
- The job check looks for words. It knows 92 tools, and it can't tell a must-have from a nice-to-have.
- She can still pick the wrong topic. Then the answer is true, but not what you asked.

## Files

| File | What it is |
| --- | --- |
| `fact-sheet.md` | Everything she is allowed to state about Neha |
| `lessons.txt`, `questions.txt`, `tech.txt`, `places.txt`, `gpus.txt` | Topics, ways to ask, what she may say, tool names, cities with their time zones, and how much memory a GPU has |
| `exam/` | Practice papers, the sealed final, and three papers she never studies: `fresh.txt`, `steps.txt` and `self.txt` |
| `data.py`, `tokens.py`, `model.py`, `train.py`, `export.py`, `facts.py` | Examples, tokenizer, transformer, training, packing, new facts without training |
| `exam.ts` | Grades her with the exact code visitors run |
| `gate.ts`, `versions.json` | The release gate and the registry of her versions |
| `training.json` | Her practice score during the first training session, from the log |
| `brain.bin` | The trained model, 1.15 MB |
| `../src/nyx-brain.ts` | The same transformer in plain TypeScript |
| `../src/nyx-steps.ts`, `../src/nyx-gpu.ts` | The maths for questions that need thinking. No model in there |

## License

[MIT](LICENSE), for everything in this folder: code, lessons, exams and weights. Take her apart, train your own. Just write your own `fact-sheet.md`, because this one is about me.
