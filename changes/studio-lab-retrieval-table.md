# What

- Lab retrieval tester renders hits as a table (kind, predicate, status, score, text) with the same `facts` styling as the other Studio tables.
- Packed context text renders in its own card under the table, with a one-line facts/tokens count.
- Freshness is a one-line badge (current/behind, as-of/latest seq, pending, failed) instead of part of a JSON dump.
- `studio/lib/api.ts` gains typed `SearchHit` and `ContextResult` shapes for `/v1/search` and `/v1/context`.

# Why

The tester printed hits, freshness, debug, and the packed context as one JSON block, which hid the ranking at a glance and made the packed block hard to read. A table plus a dedicated packed block shows what recall actually returned before an agent sees it.
