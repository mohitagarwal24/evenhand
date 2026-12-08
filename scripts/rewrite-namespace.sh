#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "$#" != 3 || ! "$1" =~ ^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$ || ! "$2" =~ ^v[1-9][0-9]*$ ]]; then
  printf 'Usage: %s DEPLOYER_ADDRESS VERSION NEW_OUTPUT_DIR\n' "$0" >&2
  exit 2
fi

python3 - "$@" <<'PY'
from pathlib import Path
import re
import shutil
import sys

address, version, destination = sys.argv[1:]
output = Path(destination)
output.mkdir(parents=True)
shutil.copytree("gno", output / "gno")
(output / "gnowork.toml").touch()
original = re.compile(r"gno\.land/([pr])/evenhand/(pmamm|shares|jury|court|markets)\b")
for path in (output / "gno").rglob("*"):
    if path.is_file() and path.suffix in (".gno", ".toml"):
        code = path.read_text()
        path.write_text(original.sub(lambda m: f"gno.land/{m[1]}/{address}/evenhand/{m[2]}/{version}", code))
for module in sorted((output / "gno").rglob("gnomod.toml")):
    print(module.read_text().split('"')[1])
PY
