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

## Repository layout

```
andromeda/      Rust workspace (Cargo.toml, Cargo.lock, rust-toolchain.toml)
andromeda-cli/  npm wrapper that launches the native `andromeda` binary
sdk/flutter/    Flutter plugin and example app, built on andromeda-ffi
apps/           Host apps (ios-runner for on-device tests)
reference/      Python scripts for PyTorch golden dumps
results/        Benchmark logs, baselines and device notes
vendor/         llama.cpp submodule, pinned to a release tag
```

## Workspace

Crate folders under `andromeda/` drop the prefix (`andromeda/core`), while package names keep it (`andromeda-core`). Internal path dependencies are declared once in `[workspace.dependencies]` and crates use `{ workspace = true }`.

| Crate | Purpose |
|---|---|
| [`andromeda-core`](andromeda/core) | `DType`, `Shape`, tensor views and errors |
| [`andromeda-kernels`](andromeda/kernels) | Scalar reference and NEON kernels, plus the backend trait |
| [`andromeda-gguf`](andromeda/gguf) | GGUF reader (mmap, metadata, tensor index, quant block types) |
| [`andromeda-format`](andromeda/format) | Own weight format: writer and mmap reader |
| [`andromeda-graph`](andromeda/graph) | Eager ops, then a plan/execute graph, arena and KV cache |
| [`andromeda-tokenizer`](andromeda/tokenizer) | Byte-level BPE, SentencePiece and chat templates |
| [`andromeda-models`](andromeda/models) | Model architectures (Qwen3, Llama, Gemma 3) |
| [`andromeda-engine`](andromeda/engine) | `Model` trait, generate/stream, sampling, speculative decoding |
| [`andromeda-quant`](andromeda/quant) | Own quantizer: rotation, codebooks and calibration |
| [`andromeda-metal`](andromeda/metal) | Metal backend and shaders |
| [`andromeda-ffi`](andromeda/ffi) | C ABI used by the Flutter app |
| [`andromeda-cli`](andromeda/cli) | `andromeda run`, `bench`, `ppl` and `quantize` |
| [`andromeda-bench`](andromeda/bench) | Microbenchmarks and a llama-bench-style pp/tg benchmark |
| [`andromeda-diff`](andromeda/diff) | Differential tests against ggml |

### Dependency direction

```
core ← kernels ← graph ← models ← engine ← { ffi, cli }
```

`gguf`, `format` and `tokenizer` depend only on `core`. `metal` plugs into the graph as a backend. `quant` depends on `kernels` and `format`.

## Building

```sh
cd andromeda
cargo build --release
cargo test
```

The toolchain is pinned in `andromeda/rust-toolchain.toml` and currently uses nightly. Release builds use fat LTO and a single codegen unit.

## Benchmarking

Results go in `results/results.csv`, one row per run. Baselines for llama.cpp live in `results/baselines.md` and device features in `results/devices.md`. Before measuring, put the device on power, turn Low Power Mode off, let it sit idle for at least 5 minutes and record its thermal state. Run 5 repetitions after a warm-up and report the mean and standard deviation.

## References

[llama.cpp / ggml](https://github.com/ggml-org/llama.cpp) is the rival and the correctness oracle. [MLX](https://github.com/ml-explore/mlx) is a reference for Apple GPU kernels. [candle](https://github.com/huggingface/candle) and [mistral.rs](https://github.com/EricLBuehler/mistral.rs) are reference Rust engines.
