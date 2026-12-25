# Nyx's brain

Nyx is the robot on [pod/neha](https://nehavoc.dev). Click her and ask something about Neha. Her brain is a language model with about one million weights, trained from random numbers on an ordinary 4-core CPU in under two hours. It runs inside the visitor's browser, so nothing anyone types is sent anywhere.

She is not trying to be ChatGPT. She has one job: answer questions about Neha **without making anything up**.

## How she answers

```
"whats her cgpa"  ->  topic: cgpa (99% sure)  ->  reads that line of fact-sheet.md  ->  "Her CGPA is 9 (as of her second year)."
```

1. Her own tokenizer cuts the question into pieces.
2. The model picks one of 100 topics, or two if the question asks two things. If it is less than 65% sure, she asks back and offers her best guesses.
3. The site's code hands her that topic's lines from the fact sheet. It also works out two things for her: the time in India, and whether a tool someone asked about is in Neha's stack.
4. The model writes the answer from those lines, one piece at a time.

## What keeps her honest

- **Digits are locked.** While she writes, she can only pick a digit if it follows the same words on the fact sheet.
- **Every sentence is checked.** It must be word for word from the fact sheet, or one she was taught in `lessons.txt`. She can't repeat herself either, and a question about two things has to get the main fact about each. If an answer fails, visitors get the fact-sheet lines instead.
- **She reads, she doesn't memorise.** In training, the numbers and some of the words on the sheet kept being swapped at random, so copying what's in front of her was the only thing that worked. That's why editing the sheet changes her answers without training again.
- **Trick messages have nothing to grab.** She has no hidden instructions to leak, and she can't write a sentence that isn't on the sheet or in her lessons.

`tests/nyx-brain.test.ts` checks all of this before every deploy.

## How well she does

Graded with the exact code visitors run. A wrong topic means she gave a true answer to a different question.

| Test | Right | Asked back | Wrong topic |
| --- | --- | --- | --- |
| Sealed final exam, first sitting (255 questions) | 89.0% | 5.5% | 5.5% |
| The same exam after more lessons, taken by a copy that never studied it | 91.4% | 3.5% | 5.1% |
| Fresh paper, taken by the first version (231 questions, at most 20 of which came up word for word in training) | 89.6% | 2.6% | 7.8% |
| The same fresh paper, taken by the Nyx on the site | 87.4% | 5.2% | 7.4% |

- **Strangers:** of 2,200 questions by other people that have nothing to do with Neha ([Natural Questions](https://github.com/google-research-datasets/natural-questions) and the held-out part of CLINC150), she turned down or asked back on 96%. For the other 4% she offered a fact about Neha that had nothing to do with it.
- **Two questions in one:** 360 of 360 answers to things like "diploma and email", asked in the middle of a chat, had the main fact about both.
- **Nothing invented:** a separate check of 927 answers found no sentence and no number that wasn't on the fact sheet or in her lessons.
- **Speed:** about 500 tokens a second and 0.15 seconds per answer on a cloud CPU. Not measured on a real phone yet.

She was taught in four sessions: from scratch (40 minutes), with naturally worded questions (25), with unfamiliar words mixed in (18), and once more when Neha's open source work changed (16). Each one ended with a few minutes going over papers that had already been graded. The first version was the average of sessions two and three. `brain.bin` is four parts session four and one part that first version: more sure of the new facts, and steadier than session four alone.

When the facts changed, the exam answers about them changed too (two questions on the fresh paper).

## Changing what she says

| You want to | Do this | Train again? |
| --- | --- | --- |
| Correct a fact | Edit the line in `fact-sheet.md` | No |
| Remove a fact | Delete the line. She'll say it's not on her sheet | No |
| Add a new fact or topic | Add the line, then a block in `lessons.txt` | Yes, from scratch for a new topic |
| Swap one topic for another | Put the new block where the old one was | Yes, `--resume` works |
| Change her wording | Edit the `say:` lines in `lessons.txt` | Yes |

```bash
pip install torch numpy
python nyx/train.py --resume nyx/brain.bin --minutes 20 --study 6   # teach her more (extra topics need a fresh start: leave out --resume)
python nyx/export.py nyx/build                                      # writes nyx/brain.bin
npm test
npm run exam                                                        # questions she never studied, with the code visitors run
```

## What she learned from

- `lessons.txt`: patterns for how people ask about each topic, and what she may say. `questions.txt`: 1,542 more questions in natural wording. `data.py` turns both into about 760,000 examples per session, with typos, chat spelling, unfamiliar words, follow-ups and two questions at once.
- Questions written by other people, so she knows what is *not* about Neha: [CLINC150](https://github.com/clinc/oos-eval) (CC BY 3.0), [HWU64](https://github.com/xliuhw/NLU-Evaluation-Data) (CC BY 4.0) and [Banking77](https://github.com/PolyAI-LDN/task-specific-datasets) (CC BY 4.0). They are downloaded for training and not stored here.

No pretrained weights and no other model's answers were used in training. The lessons and exams were written with help from an AI assistant.

## Honest limits

- The exams were written by the same hand as the lessons. Real visitors will be harder, and what they ask is the best thing to teach her next.
- She only knows this fact sheet, only speaks English, and only remembers the last topic.
- She picks and combines sentences. She doesn't reason, and she can't rephrase a fact in a new way.
- She can still pick the wrong topic. Then the answer is true, but not what you asked.

## Files

| File | What it is |
| --- | --- |
| `fact-sheet.md` | Everything she is allowed to state about Neha |
| `lessons.txt`, `questions.txt`, `tech.txt` | Topics, ways to ask, what she may say, and tool names |
| `exam/` | Practice papers, the sealed final, and a fresh paper she never studies |
| `data.py`, `tokens.py`, `model.py`, `train.py`, `export.py` | Examples, tokenizer, transformer, training, packing |
| `exam.ts` | Grades her with the exact code visitors run |
| `brain.bin` | The trained model, 1.15 MB |
| `../src/nyx-brain.ts` | The same transformer in plain TypeScript |
