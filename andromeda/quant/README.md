# andromeda-quant

The engine's own quantizer: rotation, codebooks and calibration. Output is written with `andromeda-format`.

- Depends on `andromeda-core`, `andromeda-kernels` and `andromeda-format`.
- The goal is lower bits per weight at KL divergence no worse than the llama.cpp quant it is raced against.
