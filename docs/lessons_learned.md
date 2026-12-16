# Lessons Learned

## 1. Flat clause ids broke on real policy (v0 splitter)
Real insurance PDF (19 pages) produced 85 chunks with:
- repeated ids ('1' appeared 4 times) because numbering resets per section
- header/footer text leaking into chunks
- lettered headings (A., B., C.) not detected
Fix: strip headers, hierarchical ids (9.B.4).
## 2. After hierarchical ids (v1 splitter)
- 14 content pages -> 82 clauses, ids unique (8.A.1, 9.B.4, 9.C.1)
- Remaining bugs: heading starting with a digit ("3. 30-Day Waiting Period")
  was missed and merged into the previous clause.
- Takeaway: legal numbering needs hierarchy-aware parsing; flat regex
  gives ambiguous citations.