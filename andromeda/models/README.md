# andromeda-models

Model architectures: `qwen3.rs`, `llama.rs` and `gemma3.rs`. Each reads its config from GGUF metadata and builds its prefill and decode paths on `andromeda-graph`.

- Depends on `andromeda-core`, `andromeda-graph` and `andromeda-gguf`.
- Checked layer by layer against PyTorch hidden-state dumps.
