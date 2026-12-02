# andromeda-kernels

Compute kernels and the backend trait.

Every kernel has a scalar reference implementation, and the optimized NEON versions must match it. Planned kernel families: elementwise ops, reductions, activations, norms, RoPE, softmax, GEMV/GEMM (F16 and quantized), attention, sampling and the thread pool.

- Depends on `andromeda-core`.
- `unsafe` is allowed here. Every `unsafe` block needs a `// SAFETY:` comment.
- Each kernel is tested against its scalar reference and against the equivalent ggml op through `andromeda-diff`.
