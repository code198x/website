"""Capture each Meet BASIC arc's picture from its listing (8 December 2026)."""
import importlib.util, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
P = Path.home() / "Projects/198x"
EMU = P / "Emu198x/emu198x/target/release/emu198x-spectrum"
B198X = P / "Build198x/build198x/target/release/build198x"
ROM = Path.home() / ".emu198x/roms/sinclair-zx-spectrum-48k/48.rom"
OUT = P / "Code198x/website-checker/public/images/sinclair-zx-spectrum/basic/meet-basic-course"
OUT.mkdir(parents=True, exist_ok=True)
spec = importlib.util.spec_from_file_location("vgl", P / "Code198x/code-samples/scripts/verify-game-loops.py")
vgl = importlib.util.module_from_spec(spec); spec.loader.exec_module(vgl)
for name in ("hello-spectrum", "postcard", "bust", "keep-moving"):
    tap = Path("/tmp") / f"{name}.tap"
    subprocess.run([str(B198X), "basic", str(HERE / f"{name}.bas"), "--machine", "sinclair-zx-spectrum", "--force", "-o", str(tap)], check=True)
    m = vgl.Machine([str(EMU), "--mcp", "--rom", str(ROM)])
    try:
        m.call("load_media", slot="tape-1", kind="tape", path=str(tap))
        m.call("autoload_tape", slot="tape-1", max_boot_frames=150)
        m.call("run_frames", frames=1800)
        m.call("save_screenshot", path=str(OUT / f"{name}.png"))
        print(name, "ok", flush=True)
    finally:
        m.close()
