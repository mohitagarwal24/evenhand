#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "$#" != 3 || ( "$1" != "--verify" && "$1" != "--broadcast" && "$1" != "--check" ) ]]; then
  printf 'Usage: %s --verify KEY_OR_ADDRESS VERSION | --broadcast KEY VERSION | --check ADDRESS VERSION\n' "$0" >&2
  exit 2
fi
mode="$1"
if [[ "$mode" != --check ]] && { ! command -v gnokey >/dev/null || ! command -v gno >/dev/null; }; then
  export PATH="$HOME/go/bin:$PATH"
fi

key="$2"
version="$3"
rpc=https://rpc.onyx.testnets.gno.land:443
web=https://onyx.testnets.gno.land
args=()
if [[ -n "${EVENHAND_KEY_HOME:-}" ]]; then
  args=(-home "$EVENHAND_KEY_HOME")
fi
if [[ "$mode" == --check || ( "$mode" == --verify && "$key" =~ ^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$ ) ]]; then
  address="$key"
else
  address="$(gnokey list "${args[@]}" | awk -v key="$key" '$2 == key {for(i=1;i<NF;i++) if ($i == "addr:") print $(i+1)}')"
  if [[ -z "$address" ]]; then
    printf 'No local signing key named %s was found.\n' "$key" >&2
    exit 1
  fi
fi

scratch="$(mktemp -d)"
trap 'rm -r -- "$scratch"' EXIT
scripts/rewrite-namespace.sh "$address" "$version" "$scratch/release"
if [[ "$mode" != --check ]]; then
  (
    cd "$scratch/release"
    gno test ./gno/...
    gno lint ./gno/...
  )
fi
if [[ "$mode" == "--verify" ]]; then
  exit 0
fi

python3 - "$rpc" <<'PY'
import json
import sys
import urllib.request

with urllib.request.urlopen(sys.argv[1] + "/status", timeout=15) as body:
    status = json.load(body)["result"]
if status["node_info"]["network"] != "onyx-1" or status["sync_info"]["catching_up"]:
    raise SystemExit("Expected a synced onyx-1 node.")
PY
if [[ "$mode" == --broadcast ]]; then
  gnokey query -remote "$rpc" "bank/balances/$address"
fi

package_state() {
  python3 - "$rpc" "$1" "$2" <<'PY'
import base64
import json
from pathlib import Path
import sys
import urllib.parse
import urllib.request

rpc, module, directory = sys.argv[1:]


def query(path, data):
    params = {"path": json.dumps(path), "data": "0x" + data.encode().hex()}
    with urllib.request.urlopen(f"{rpc}/abci_query?{urllib.parse.urlencode(params)}", timeout=15) as body:
        response = json.load(body)["result"]["response"]["ResponseBase"]
    if response["Error"]:
        raise SystemExit(f"{path} query failed for {data}: {response['Error']}")
    return base64.b64decode(response["Data"] or "")

metadata = json.loads(query("vm/qpkgmeta_json", module))
status = metadata.get("status")
if metadata.get("path") != module or status not in {"absent", "inert", "live"}:
    raise SystemExit(f"Unexpected package metadata for {module}: {metadata}")
if status != "live":
    print(status)
    raise SystemExit(0)
if metadata.get("pending"):
    raise SystemExit(f"Live package has pending changes: {module}")

manifest = query("vm/qfile", module)
files = {p.name for p in Path(directory).glob("*.gno") if not p.name.endswith("_test.gno")}
on_chain = {name for name in manifest.decode().splitlines() if name.endswith(".gno") and not name.endswith("_test.gno")}
if files != on_chain:
    raise SystemExit(f"Package path is occupied by different files: {module}")
for name in files:
    body = query("vm/qfile", f"{module}/{name}")
    if body != (Path(directory) / name).read_bytes():
        raise SystemExit(f"Package path is occupied by different source: {module}/{name}")
print("active")
PY
}

for component in p/pmamm p/shares p/jury r/court r/markets; do
  category="${component%/*}"
  component="${component#*/}"
  path="gno.land/$category/$address/evenhand/$component/$version"
  directory="$scratch/release/gno/$category/evenhand/$component"
  state="$(package_state "$path" "$directory")"
  if [[ "$mode" == --check ]]; then
    if [[ "$state" != active ]]; then
      printf 'Expected an active Onyx package. %s is %s.\n' "$path" "$state" >&2
      exit 1
    fi
    printf 'Active, matching source %s/%s\n' "$web" "${path#gno.land/}"
    continue
  fi
  if [[ "$state" == absent ]]; then
    gnokey maketx addpkg "${args[@]}" -remote "$rpc" -chainid onyx-1 -pkgpath "$path" -pkgdir "$directory" \
      -gas-wanted "${EVENHAND_DEPLOY_GAS:-50000000}" -gas-fee "${EVENHAND_DEPLOY_FEE:-150000ugnot}" \
      -max-deposit "${EVENHAND_MAX_DEPOSIT:-30000000ugnot}" "$key"
  fi
  if [[ "$state" != active ]]; then
    printf 'Waiting for activation of %s\n' "$path"
    for ((attempt=0; attempt<12; attempt++)); do
      state="$(package_state "$path" "$directory")"
      [[ "$state" != active ]] || break
      sleep 10
    done
  fi
  if [[ "$state" != active ]]; then
    printf 'Still waiting for %s. Check https://gpas.onyx.testnets.gno.land/ before rerunning.\n' "$path" >&2
    exit 1
  fi
  printf 'Active %s/%s\n' "$web" "${path#gno.land/}"
done
