# Lessons Learned

What failed while building Docsy, and how it was fixed.

## 1. Flat clause ids broke on a real policy (v0 splitter)
Real insurance PDF (19 pages) produced 85 chunks with:
- repeated ids ("1" appeared 4 times) because numbering resets per section
- header/footer text leaking into chunks
- lettered headings (A., B., C.) not detected

**Fix:** strip repeated headers/footers, skip premium-rate tables, and build
hierarchical ids (`9.B.4`).

## 2. Hierarchical ids (v1 splitter)
- 14 content pages produced 82 clauses with unique ids (`8.A.1`, `9.B.4`, `9.C.1`).
- Remaining bug: a heading starting with a digit ("3. 30-Day Waiting Period")
  was missed and merged into the previous clause.

**Fix:** allow headings to start with a digit, and add a regression test.
**Takeaway:** legal numbering needs hierarchy-aware parsing. A flat regex gives
ambiguous citations.

## 3. Vector-only retrieval missed legal wording
Query "Is knee replacement covered?": vector ranked `9.C.17` and `8` on top.
BM25 found `8.A.1.2` (exact term match), and hybrid (RRF) put `9.A.2` first.

**Takeaway:** legal text mixes exact terms with paraphrase, so dense and
keyword search complement each other.

## 4. Cosine similarity cannot decide abstention
Vector scores for relevant questions (about 0.66) and an irrelevant one
("cricket injury", 0.62) are too close to separate with a threshold.

**Fix:** the LLM must answer `NOT_FOUND` when the context lacks evidence.
A low similarity floor only skips obviously unrelated queries.

## 5. LLM output format drift
Gemini wrote `[9.A.2, 9.A.2.vi (Table A)]`. A strict single-id regex returned
no citations.

**Fix:** parse every id inside a bracket and keep only ids that were actually
retrieved, which also drops invented citations.

## 6. Provider reliability
The Gemini free tier returned `503 UNAVAILABLE` under load.

**Fix:** retry transient 503/429 errors with exponential backoff.

## 7. Retrieval ablation (n=38 answerable questions, 1 document)

| Setup | hit@5 | recall@5 | MRR |
|---|---|---|---|
| Vector only | 0.92 | 0.92 | 0.86 |
| BM25 only | 0.97 | 0.97 | 0.90 |
| Hybrid (RRF) | 1.00 | 0.99 | 0.93 |

Hybrid helps most on MRR: the right clause ranks higher.

**Caveats:** I wrote the questions and gold ids from the same PDF, so the
numbers are optimistic. One early "miss" was a wrong gold id (a sub-heading the
splitter does not split), not a retrieval failure. Next step: questions written
by someone who has not seen the PDF.

## 8. Multi-part questions
Pasting three questions into one message gave a mixed query and a correct
"no evidence" answer. **Future work:** split multi-part questions into
sub-questions before retrieval.