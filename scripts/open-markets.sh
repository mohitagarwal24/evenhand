#!/usr/bin/env bash
# Opens the Evenhand launch markets on Onyx from a local gnokey key.
#
#   scripts/open-markets.sh KEY facts            print the fact-market calls
#   scripts/open-markets.sh KEY facts --broadcast
#   scripts/open-markets.sh KEY jury --broadcast
#
# Open jury markets only after real jurors have staked: a juror qualifies only
# for markets that open after their registration.
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "$#" -lt 2 || ( "$2" != facts && "$2" != jury ) || ( "$#" == 3 && "$3" != --broadcast ) ]]; then
  printf 'Usage: %s KEY facts|jury [--broadcast]\n' "$0" >&2
  exit 2
fi
if ! command -v gnokey >/dev/null; then
  export PATH="$HOME/go/bin:$PATH"
fi

key="$1"
set_name="$2"
broadcast="${3:-}"
rpc="${EVENHAND_RPC:-https://rpc.onyx.testnets.gno.land:443}"
chain="${EVENHAND_CHAIN:-onyx-1}"
min_jurors="${EVENHAND_MIN_JURORS:-5}"
realm="${EVENHAND_REALM:-gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1}"
court="$(sed -E 's#/markets(/v[0-9]+)?$#/court\1#' <<<"$realm")"
funding="${EVENHAND_FUNDING:-25000000}"
reward=100000
args=()
if [[ -n "${EVENHAND_KEY_HOME:-}" ]]; then
  args=(-home "$EVENHAND_KEY_HOME")
fi

utc() { date -u -d "$1" +%s; }
now="$(date -u +%s)"

markets=()
if [[ "$set_name" == facts ]]; then
  markets+=("CreateFactMarket|$((funding + reward))|Will Onyx reach block 2,000,000 before December 21, 2026 at 12:00 UTC?|YES if the Onyx block height reaches 2,000,000 and anyone calls Observe before the close time. The realm reads the height with runtime.ChainHeight, so no outside source is involved. NO if the close time passes first.|2||2000000|$(utc '2026-12-21 12:00')|6000")
  markets+=("CreateFactMarket|$((funding + reward))|Will 200 usernames be registered on Onyx before December 31, 2026 at 12:00 UTC?|YES if the Onyx user registry (gno.land/r/sys/users) holds at least 200 names and anyone calls Observe before the close time. NO if the close time passes first.|1||200|$(utc '2026-12-31 12:00')|4500")
else
  jurors="$(gnokey query -remote "$rpc" vm/qeval -data "$court.registry.Size()" 2>/dev/null | sed -n 's/^data: (\([0-9]*\) int)$/\1/p' || true)"
  printf 'Jurors registered in %s: %s\n' "$court" "${jurors:-unknown}"
  if [[ -z "$jurors" || "$jurors" -lt "$min_jurors" ]]; then
    printf 'Expected at least %s registered jurors. The three walkthrough jurors count, but their keys are retired. Recruit jurors at https://evenhand-court.vercel.app/jury first.\n' "$min_jurors" >&2
    exit 1
  fi
  markets+=("CreateJuryMarket|$funding|Will the Gnome Tavern hackathon winners be announced publicly by December 31, 2026?|YES if the organizers publish the list of winners on DoraHacks or an official Gno.land channel (blog, X account or Discord announcements) by December 31, 2026 at 23:59 UTC. NO if no winners list is public by then. INVALID if the hackathon is cancelled.|$(utc '2026-12-31 23:59')|5000|86400|86400|86400|86400|2|1000000")
fi

address="$(gnokey list "${args[@]}" | awk -v key="$key" '$2 == key {for(i=1;i<NF;i++) if ($i == "addr:") print $(i+1)}')"
if [[ -z "$address" ]]; then
  printf 'No local signing key named %s was found.\n' "$key" >&2
  exit 1
fi
printf 'Creator %s\n' "$address"
gnokey query -remote "$rpc" "bank/balances/$address" | sed -n 's/^data: /Balance /p'

password=
if [[ "$broadcast" == --broadcast ]]; then
  read -r -s -p "Password for $key: " password
  printf '\n'
fi

for spec in "${markets[@]}"; do
  IFS='|' read -r -a field <<<"$spec"
  func="${field[0]}"
  send="${field[1]}ugnot"
  call_args=()
  for value in "${field[@]:2}"; do
    call_args+=(-args "$value")
  done
  close_index=$([[ "$func" == CreateFactMarket ]] && echo 7 || echo 4)
  close="${field[$close_index]}"
  if (( close < now + 3600 || close > now + 30 * 86400 - 600 )); then
    printf 'Skipping "%s": its close time is outside the 30-day window.\n' "${field[2]}" >&2
    continue
  fi
  printf '\n%s · %s\n  %s\n' "$func" "$send" "${field[2]}"
  if [[ "$broadcast" != --broadcast ]]; then
    continue
  fi
  printf '%s\n' "$password" | gnokey maketx call "${args[@]}" -remote "$rpc" -chainid "$chain" -insecure-password-stdin \
    -gas-fee 1000000ugnot -gas-wanted 100000000 -max-deposit 10000000ugnot \
    -pkgpath "$realm" -func "$func" -send "$send" "${call_args[@]}" "$key" |
    sed -n '/^(/p; /^TX HASH:/p; /^GAS USED:/p'
done

if [[ "$broadcast" != --broadcast ]]; then
  printf '\nDry run. Add --broadcast to sign and send these calls.\n'
fi
