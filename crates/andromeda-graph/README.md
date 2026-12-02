# andromeda-graph

Execution layer: eager ops first, then a planned graph. Covers shape and dtype inference, static memory planning into a single arena, a zero-allocation executor, the KV cache, chunked prefill, fusions and a profiler.

- Depends on `andromeda-core` and `andromeda-kernels`.
- Contains no `unsafe` code.
