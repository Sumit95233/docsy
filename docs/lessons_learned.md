# Lessons Learned

## 1. Flat clause ids broke on real policy (v0 splitter)
Real insurance PDF (19 pages) produced 85 chunks with:
- repeated ids ('1' appeared 4 times) because numbering resets per section
- header/footer text leaking into chunks
- lettered headings (A., B., C.) not detected
Fix: strip headers, hierarchical ids (9.B.4).