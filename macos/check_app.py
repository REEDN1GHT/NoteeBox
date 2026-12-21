"""Launch the actual signed executable with a temporary profile, not a headless UI substitute."""
from pathlib import Path
import subprocess
import sys

binary = Path(sys.argv[1]).resolve(strict=True)
language = sys.argv[2]
run = subprocess.run([binary, "--mac-smoke-test", f"--language={language}"],
                     timeout=60, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
print(run.stdout, flush=True)
if run.returncode != 0 or "NOTEEBOX_MAC_SMOKE_OK" not in run.stdout:
    raise SystemExit(f"macOS smoke test failed ({language}, exit {run.returncode})")
