#!/usr/bin/env python3
"""Build the PyPI distribution of the VoiceFlow server.

The repository is an application, not a library: its modules are called core,
services and so on. They are shipped under voiceflow_server/app/ so they cannot collide
with other installed packages, and only git-tracked files are included.

    python packaging/build_pypi.py      # writes wheel and sdist to dist/pypi/
"""
import pathlib
import shutil
import subprocess
import sys
import tempfile

NAME = "omnismart-voiceflow"
PACKAGE = "voiceflow_server"
VERSION = "0.1.0"
SUMMARY = "VoiceFlow API server: multi-provider speech to text and a realtime voice agent."
INCLUDE = ["api.py", "core", "services"]
SKIP = ("pytest", "pytest-asyncio")
EXTRAS = {}

ROOT = pathlib.Path(__file__).resolve().parent.parent

CLI = """import argparse
import os
import pathlib
import sys


def main():
    parser = argparse.ArgumentParser(prog="voiceflow-server")
    parser.add_argument("command", choices=["serve"])
    parser.add_argument("--host", default=os.getenv("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.getenv("PORT", "8002")))
    args = parser.parse_args()
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "app"))
    import uvicorn
    uvicorn.run("api:app", host=args.host, port=args.port)


if __name__ == "__main__":
    main()
"""


def requirements():
    for line in (ROOT / "requirements.txt").read_text().splitlines():
        line = line.split("#")[0].strip()
        if line and not line.startswith(SKIP):
            yield line


def main():
    tracked = subprocess.check_output(
        ["git", "ls-files", "--", *INCLUDE, "LICENSE", "README.md"], cwd=ROOT, text=True
    ).split()
    with tempfile.TemporaryDirectory() as tmp:
        stage = pathlib.Path(tmp)
        for name in tracked:
            target = stage / name if name in ("LICENSE", "README.md") else stage / PACKAGE / "app" / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / name, target)
        (stage / PACKAGE / "__init__.py").write_text(f'__version__ = "{VERSION}"\n')
        (stage / PACKAGE / "cli.py").write_text(CLI)
        deps = "".join(f'  "{d}",\n' for d in requirements())
        extras = "".join(f"{k} = {v!r}\n" for k, v in EXTRAS.items())
        (stage / "pyproject.toml").write_text(f"""[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "{NAME}"
version = "{VERSION}"
description = "{SUMMARY}"
readme = "README.md"
license = "AGPL-3.0-only"
license-files = ["LICENSE"]
requires-python = ">=3.10"
authors = [{{ name = "Yacine" }}]
dependencies = [
{deps}]

[project.optional-dependencies]
{extras}
[project.scripts]
voiceflow-server = "{PACKAGE}.cli:main"

[project.urls]
Source = "https://github.com/Yacine-ai-tech/VoiceFlow"

[tool.hatch.build.targets.wheel]
packages = ["{PACKAGE}"]
""")
        subprocess.check_call([sys.executable, "-m", "build", "--outdir", str(ROOT / "dist" / "pypi"), str(stage)])


if __name__ == "__main__":
    main()
