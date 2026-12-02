#!/usr/bin/env python3
"""Copy a built `andromeda` binary into andromeda-cli/vendor/<triple>/bin/.

Usage:
    python3 scripts/stage_native.py                 # host triple, release profile
    python3 scripts/stage_native.py --target aarch64-apple-darwin --profile release
"""

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

CLI_ROOT = Path(__file__).resolve().parent.parent
WORKSPACE = CLI_ROOT.parent / "andromeda"


def host_triple() -> str:
    out = subprocess.run(["rustc", "-vV"], cwd=WORKSPACE, capture_output=True, text=True, check=True)
    for line in out.stdout.splitlines():
        if line.startswith("host: "):
            return line.removeprefix("host: ").strip()
    sys.exit("could not determine host triple from `rustc -vV`")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--target", help="Rust target triple (default: host)")
    parser.add_argument("--profile", default="release")
    args = parser.parse_args()

    host = host_triple()
    triple = args.target or host
    exe = "andromeda.exe" if "windows" in triple else "andromeda"

    # cargo puts host builds in target/<profile>, cross builds in target/<triple>/<profile>.
    candidates = [WORKSPACE / "target" / triple / args.profile / exe]
    if triple == host:
        candidates.append(WORKSPACE / "target" / args.profile / exe)
    src = next((c for c in candidates if c.exists()), None)
    if src is None:
        flag = "" if triple == host else f" --target {triple}"
        sys.exit(f"binary not found in {[str(c) for c in candidates]}\n"
                 f"build it first: (cd andromeda && cargo build --profile {args.profile} -p andromeda-cli{flag})")

    dest_dir = CLI_ROOT / "vendor" / triple / "bin"
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / exe
    shutil.copy2(src, dest)
    print(f"staged {src} -> {dest}")


if __name__ == "__main__":
    main()
