"""Launch the actual signed executable with a temporary profile, not a headless UI substitute."""
from pathlib import Path
import subprocess
import sys

binary = Path(sys.argv[1]).resolve(strict=True)
language = sys.argv[2]
if language == "ru":
    # Open a second application's full screen only after Settings is shown
    # on the initial desktop. No test code is embedded in the installed panel.
    with subprocess.Popen([binary, "--mac-smoke-test", "--language=ru", "--probe-fullscreen"],
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, text=True) as app:
        def wait_for(marker):
            for line in app.stdout:
                print(line, end="", flush=True)
                if marker in line:
                    return
            raise RuntimeError("Missing signal " + marker)

        try:
            wait_for("WAIT_FULLSCREEN")
            with subprocess.Popen([sys.argv[3]], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True) as probe:
                try:
                    if probe.stdout.readline().strip() != "FULLSCREEN":
                        raise RuntimeError("Probe did not enter full screen")
                    print("show", file=app.stdin, flush=True)
                    wait_for("CHECK_FULLSCREEN")
                    print(app.pid, file=probe.stdin, flush=True)
                    status = probe.wait(timeout=10)
                    if status:
                        raise RuntimeError(f"Fullscreen foreground / stacking check failed ({status})")
                    print("OK foreground, Space, layer and pointer verified", flush=True)
                    print("done", file=app.stdin, flush=True)
                finally:
                    if probe.poll() is None:
                        probe.kill()
            wait_for("NOTEEBOX_MAC_SMOKE_OK")
            if app.wait(timeout=15):
                raise RuntimeError("App teardown failed")
        finally:
            if app.poll() is None:
                app.kill()
else:
    run = subprocess.run([binary, "--mac-smoke-test", f"--language={language}"],
                         timeout=60, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    print(run.stdout, flush=True)
    if run.returncode != 0 or "NOTEEBOX_MAC_SMOKE_OK" not in run.stdout:
        raise SystemExit(f"macOS smoke test failed ({language}, exit {run.returncode})")
