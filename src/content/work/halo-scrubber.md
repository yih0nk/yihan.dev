Support tickets, case files and email threads are full of things you shouldn't pass along. Halo Scrubber is a small model that rewrites a document before it goes to a colleague or a cloud AI. Names, contacts, addresses and account numbers become numbered placeholders. The same person gets the same placeholder all the way through, so "J. Hollis" and "HOLLIS" both become `[PERSON_1]` and the text still makes sense.

[Melody Yin](https://melodyy.in) and I trained it in December 2026 for White Circle's Halo Competition. I built the document generator, the scorer, the training jobs, the court split and the attack. Melody built the Wikipedia evaluation and the GLiNER and large-model baselines.

{fig:video}

## The problem | The farrier problem

Tools that only tag names miss descriptions. "The only farrier in a village of 400" names nobody and still points at one person. The model rewrites that as "someone" and keeps the amounts and deadlines a reader needs.

Before training anything we ran the usual tools on our test documents. Presidio replaced a third to a half of the phrases that were supposed to stay. GLiNER left 93 to 98% of the indirect descriptions in place. A much larger untuned model, Qwen3-30B, scored about the same as the untuned 4B one, so a bigger model wasn't the fix.

## The data | Documents with known answers

To score a scrubber you need to know every private detail in a document, in every form it was written. So we generated the documents ourselves. Each one starts as a template with slots, and the details are planted into the slots. That means the list of strings that must not survive is known before the model sees the text.

The hardest level adds name variants, phone numbers written as bare digits, emails spelled out as "name at domain dot com", a relative with the same surname, and phrases that look private but have to stay.

Templates alone weren't enough. A model trained only on them scored 0.993 on more templates and 0.845 on documents written by a model. So we had DeepSeek write 24 kinds of document around the same planted details, with a checker that refused any reply holding a name, email or long number outside a slot. Adding 454 of those to the training set cut the indirect descriptions left behind in unseen model-written documents from 39.7% to 4.9%. That was the largest single gain in the project.

Once the same model had written both the training and the test documents, that test no longer showed how the scrubber does on unfamiliar text. The final test set uses 90 documents from a second writer, MiniMax, plus court judgments from the Text Anonymization Benchmark.

## Training | Scoring and training

The score pays for two things at once: keeping the text and removing the details. A scrubber that deletes everything scores zero, and so does one that changes nothing. A leak is any string from the answer list that survives as whole words. The matching is exact and runs offline, with no AI judge.

The model is Qwen3-4B with a LoRA adapter, trained on 6,018 examples: 2,000 template documents, the 454 written ones and 3,564 court passages. One run takes about 20 minutes on a single H100. It is English only.

## Dead ends | What we tried and dropped

Reinforcement learning on top of the fine-tune had almost nothing to learn from, because only 52 of 1,454 documents showed a real spread of scores between samples.

Training on the court annotators' own masks made the model leak more than the untuned one, 11.2% against 8.5%. Stricter references, which mask every marked phrase unless it is common across passages and rarely masked, brought that down to 4.0%.

One retrain went wrong in a way the score nearly hid. The model began swapping ordinary words, "harbour" for "main", and the score on planted documents only moved from 0.993 to 0.975. Of the words it had newly masked, 777 fell outside what the annotators marked and 51 inside. We tightened the references and dropped that run.

## Results | Results

On the 592 test texts least like the training data, private details left behind dropped from 16.6% to 4.1%, and the score rose from 0.708 to 0.895. The 592 are the 90 second-writer documents plus 251 court passages, with each court passage scored under two instructions, a standard one and a strict one.

{fig:pair}

Melody reran the whole recipe on her own and landed within 0.004 of the first run.

We also attacked the output. A larger model read each scrubbed text and tried to pick the person a description belonged to out of eight candidates. On the original text it picked right 99.1% of the time. After Presidio it was 97.2%. After our model it was 33.2%, where guessing gives 12.5%.
