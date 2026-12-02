# andromeda-rs

An on-device LLM inference engine written in Rust.

**The bar:** faster prefill and decode than [llama.cpp](https://github.com/ggml-org/llama.cpp) on the same device, at matched quality. The first targets are Apple Silicon (M1 Pro) and iPhone 17 (A19). Other platforms come later.

> **Status:** early development. The workspace is scaffolded and no engine code exists yet.

## Goals

- Beat llama.cpp's prefill (pp512) and decode (tg128) throughput at matched quality.
- Run Qwen3, Llama 3.2 and Gemma 3 correctly.
- Ship in a Flutter app on iPhone.
- Keep every kernel behind a backend interface with a scalar reference, so Android, x86 and other GPUs can be added later.

## Ground rules

- **Speed only counts at matched quality.** Quality is measured as KL divergence against FP16 logits, and the result must be no worse than the llama.cpp quant it is compared with.
- **Measured the way llama.cpp measures.** Prefill is pp512, decode is tg128, and both are also run at context depth 4096.
- **Every result is reproducible.** Each row records the commit, the pinned llama.cpp tag, the device, the backend, the thread count, the model and quant, and the depth.
- **`unsafe` is contained.** It appears only in `kernels`, `gguf`, `format`, `metal` and `ffi`. Every `unsafe` block carries a `// SAFETY:` comment.

## Workspace

| Crate | Purpose |
|---|---|
| [`andromeda-core`](crates/andromeda-core) | `DType`, `Shape`, tensor views and errors |
| [`andromeda-kernels`](crates/andromeda-kernels) | Scalar reference and NEON kernels, plus the backend trait |
| [`andromeda-gguf`](crates/andromeda-gguf) | GGUF reader (mmap, metadata, tensor index, quant block types) |
| [`andromeda-format`](crates/andromeda-format) | Own weight format: writer and mmap reader |
| [`andromeda-graph`](crates/andromeda-graph) | Eager ops, then a plan/execute graph, arena and KV cache |
| [`andromeda-tokenizer`](crates/andromeda-tokenizer) | Byte-level BPE, SentencePiece and chat templates |
| [`andromeda-models`](crates/andromeda-models) | Model architectures (Qwen3, Llama, Gemma 3) |
| [`andromeda-engine`](crates/andromeda-engine) | `Model` trait, generate/stream, sampling, speculative decoding |
| [`andromeda-quant`](crates/andromeda-quant) | Own quantizer: rotation, codebooks and calibration |
| [`andromeda-metal`](crates/andromeda-metal) | Metal backend and shaders |
| [`andromeda-ffi`](crates/andromeda-ffi) | C ABI used by the Flutter app |
| [`andromeda-cli`](crates/andromeda-cli) | `andromeda run`, `bench`, `ppl` and `quantize` |
| [`andromeda-bench`](bench/andromeda-bench) | Microbenchmarks and a llama-bench-style pp/tg benchmark |
| [`andromeda-diff`](bench/andromeda-diff) | Differential tests against ggml |

Other directories: `flutter/` (Flutter plugin and example app), `apps/ios-runner/` (iOS host for on-device tests), `reference/` (Python scripts for PyTorch golden dumps), `results/` (benchmark logs, baselines and device notes) and `vendor/llama.cpp` (git submodule pinned to a release tag).

### Dependency direction

```
core ← kernels ← graph ← models ← engine ← { ffi, cli }
```

`gguf`, `format` and `tokenizer` depend only on `core`. `metal` plugs into the graph as a backend. `quant` depends on `kernels` and `format`.

## Building

```sh
cargo build --release
cargo test
```

The toolchain is pinned in `rust-toolchain.toml` and currently uses nightly. Release builds use fat LTO and a single codegen unit.

## Benchmarking

Results go in `results/results.csv`, one row per run. Baselines for llama.cpp live in `results/baselines.md` and device features in `results/devices.md`. Before measuring, put the device on power, turn Low Power Mode off, let it sit idle for at least 5 minutes and record its thermal state. Run 5 repetitions after a warm-up and report the mean and standard deviation.

## References

[llama.cpp / ggml](https://github.com/ggml-org/llama.cpp) is the rival and the correctness oracle. [MLX](https://github.com/ml-explore/mlx) is a reference for Apple GPU kernels. [candle](https://github.com/huggingface/candle) and [mistral.rs](https://github.com/EricLBuehler/mistral.rs) are reference Rust engines.
