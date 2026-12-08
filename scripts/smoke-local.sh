#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
if ! command -v gnodev >/dev/null || ! command -v gnokey >/dev/null; then
  export PATH="$HOME/go/bin:$PATH"
fi

scratch="$(mktemp -d)"
node_pid=
cleanup() {
  if [[ -n "$node_pid" ]]; then
    kill "$node_pid" 2>/dev/null || true
    wait "$node_pid" 2>/dev/null || true
  fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

rpc="${EVENHAND_LOCAL_RPC:-127.0.0.1:27257}"
web="${EVENHAND_LOCAL_WEB:-127.0.0.1:8722}"
if [[ "$rpc" != 127.0.0.1:* || "$web" != 127.0.0.1:* ]]; then
  printf 'The smoke test requires loopback listeners.\n' >&2
  exit 1
fi
if curl -fsS "http://$rpc/status" >/dev/null 2>&1 || curl -fsS "http://$web/" >/dev/null 2>&1; then
  printf 'Choose unused local listener ports.\n' >&2
  exit 1
fi
deposit=20000000ugnot
password=disposable-evenhand-demo
markets=gno.land/r/evenhand/markets
court=gno.land/r/evenhand/court
names=gno.land/r/sys/namereg/v0

declare -A addresses
accounts=()
for actor in creator trader challenger jurorone jurortwo; do
  output="$(printf '%s\n%s\n' "$password" "$password" | gnokey add -home "$scratch" -insecure-password-stdin -nobackup "$actor" 2>&1)"
  addresses[$actor]="$(sed -n 's/.*addr: \(g1[a-z0-9]*\) .*/\1/p' <<<"$output")"
  [[ -n "${addresses[$actor]}" ]]
  accounts+=(-add-account "${addresses[$actor]}=500000000ugnot")
done

gnodev local -home "$scratch" -no-watch -empty-blocks   -node-rpc-listener "$rpc" -web-listener "$web" -paths "$names"   "${accounts[@]}" >"$scratch/gnodev.log" 2>&1 &
node_pid=$!
for ((try=0; try<90; try++)); do
  if curl -fsS "http://$web/r/evenhand/markets" >/dev/null 2>&1; then
    break
  fi
  if ! kill -0 "$node_pid" 2>/dev/null; then
    tail -15 "$scratch/gnodev.log" >&2
    exit 1
  fi
  sleep 1
done
curl -fsS "http://$web/r/evenhand/markets" >"$scratch/home.html"
grep -q 'No markets have been created' "$scratch/home.html"

call() {
  local actor="$1" package="$2" action="$3"
  shift 3
  if ! receipt="$(printf '%s\n' "$password" | gnokey maketx call \
      -home "$scratch" -remote "$rpc" -chainid dev -insecure-password-stdin \
      -gas-fee 150000ugnot -gas-wanted 50000000 -max-deposit "$deposit" \
      -pkgpath "$package" -func "$action" "$@" "$actor" 2>&1)"; then
    printf '%s %s failed\n%s\n' "$actor" "$action" "$receipt" >&2
    return 1
  fi
  printf '%s %s\n' "$actor" "$action"
  sed -n '/^GAS USED:/p; /^STORAGE FEE:/p; /^TX HASH:/p' <<<"$receipt"
}

returned_amount() {
  local amount
  amount="$(sed -nE 's/^\(([0-9]+) int64\)$/\1/p' <<<"$receipt")"
  if [[ ! "$amount" =~ ^[0-9]+$ ]]; then
    printf 'Expected one int64 transaction result.\n%s\n' "$receipt" >&2
    return 1
  fi
  printf '%s\n' "$amount"
}

chain_time() {
  curl -fsS "http://$rpc/status" | python3 -c '
import datetime, json, sys
time = json.load(sys.stdin)["result"]["sync_info"]["latest_block_time"]
print(int(datetime.datetime.fromisoformat(time[:19] + "+00:00").timestamp()))
'
}

wait_until() {
  local end="$1" current
  for ((try=0; try<150; try++)); do
    current="$(chain_time)"
    if [[ "$current" -ge "$end" ]]; then
      return
    fi
    sleep 1
  done
  printf 'Local chain did not reach %s.\n' "$end" >&2
  return 1
}

read_json() {
  curl -fsS -G "http://$rpc/abci_query"     --data-urlencode 'path="vm/qeval"' --data-urlencode "data=0x$(printf '%s' "$1" | od -An -v -tx1 | tr -d ' \n')" |
    python3 -c '
import base64, json, sys
r = json.load(sys.stdin)["result"]["response"]
if r.get("ResponseBase", {}).get("Error") or not r.get("ResponseBase", {}).get("Data", r.get("Data")):
    print(r, file=sys.stderr)
    raise SystemExit(1)
value = base64.b64decode(r.get("ResponseBase", {}).get("Data", r.get("Data"))).decode()
if not value.startswith("(") or not value.endswith(" string)"):
    raise SystemExit(f"Unexpected query result: {value}")
print(json.loads(value[1:-8]))
'
}

for actor in trader jurorone jurortwo; do
  case "$actor" in
    trader) suffix=101 ;;
    jurorone) suffix=202 ;;
    jurortwo) suffix=303 ;;
  esac
  call "$actor" "$names" Register -args "nym-ehdemo$suffix"
  call "$actor" "$court" Register -send 1000000ugnot
done
wait_until "$(( $(chain_time) + 1 ))"
close="$(( $(chain_time) + 80 ))"
call creator "$markets" CreateJuryMarket -send 10000000ugnot   -args '[DEMO] Did the community event meet the published rules?'   -args 'YES requires the signed opening report. NO if the report is absent, INVALID if evidence is insufficient.'   -args "$close" -args 5000 -args 60 -args 60 -args 60 -args 60 -args 2 -args 1000000
call trader "$markets" Buy -send 500000ugnot -args 1 -args 0 -args 1
yes_shares="$(returned_amount)"
call trader "$markets" Sell -args 1 -args 0 -args "$yes_shares" -args 1
call challenger "$markets" Buy -send 500000ugnot -args 1 -args 1 -args 1
no_shares="$(returned_amount)"

height="$(curl -fsS "http://$rpc/status" | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"]["sync_info"]["latest_block_height"])')"
call creator "$markets" CreateFactMarket -send 5100000ugnot   -args '[DEMO] Will the chain reach the target block?' -args 'The threshold must be observed before close.'   -args 2 -args '' -args "$((height+3))" -args "$((close+60))" -args 5000
call trader "$markets" Buy -send 100000ugnot -args 2 -args 0 -args 1
fact_shares="$(returned_amount)"
call challenger "$markets" Observe -args 2
call trader "$markets" Redeem -args 2
[[ "$(returned_amount)" == "$fact_shares" ]]
curl -fsS "http://$web/r/evenhand/markets:m/2" >"$scratch/fact.html"
grep -q 'Outcome YES' "$scratch/fact.html"

printf 'Waiting for the jury market to close.\n'
wait_until "$close"
call creator "$markets" Propose -send 1000000ugnot -args 1 -args 1 -args 'Initial report indicated YES.'
call challenger "$markets" Dispute -send 1000000ugnot -args 1
domain="$court#1"
reason='The signed opening report is absent.'
salt=8f05e8bcf8f05312dbdb209fc4af6a2c
hash() {
  python3 scripts/vote-hash.py "$domain" "${addresses[$1]}" 2 --reason "$reason" --salt "$salt"
}
if call trader "$court" Commit -args 1 -args "$(hash trader)" >"$scratch/recusal.log" 2>&1; then
  printf 'A trader was incorrectly permitted to vote.\n' >&2
  exit 1
fi
grep -q 'conflicted' "$scratch/recusal.log"
printf 'Court recused the trader after selling all %s YES shares.\n' "$yes_shares"
call jurorone "$court" Commit -args 1 -args "$(hash jurorone)"
call jurortwo "$court" Commit -args 1 -args "$(hash jurortwo)"
curl -fsS "http://$web/r/evenhand/court:case/1" >"$scratch/commit.html"
grep -q 'No votes have been revealed' "$scratch/commit.html"

case_json="$(read_json "$court.CaseJSON(1)")"
commit_end="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["commitEnd"])' <<<"$case_json")"
reveal_end="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["revealEnd"])' <<<"$case_json")"
printf 'Waiting for the reveal window.\n'
wait_until "$commit_end"
call jurorone "$court" Reveal -args 1 -args 2 -args "$reason" -args "$salt"
call jurortwo "$court" Reveal -args 1 -args 2 -args "$reason" -args "$salt"
printf 'Waiting for finalization.\n'
wait_until "$reveal_end"
call challenger "$markets" FinalizeJury -args 1
sed -n 's/^EVENTS:[[:space:]]*//p' <<<"$receipt" | python3 -c '
import json, sys

challenger, juror_one, juror_two = sys.argv[1:]
expected = sorted([(challenger, 1_000_000), (juror_one, 500_000), (juror_two, 500_000)])
transfers = sorted(
    (event["to"], coin["amount"])
    for event in json.load(sys.stdin)
    if "from" in event and "to" in event
    for coin in event["coins"]
    if coin["denom"] == "ugnot"
)
if transfers != expected:
    raise SystemExit(f"Unexpected bond transfers: {transfers}; expected {expected}")
print("Verified the bond return for the challenger and both juror payouts.")
' "${addresses[challenger]}" "${addresses[jurorone]}" "${addresses[jurortwo]}"
call challenger "$markets" Redeem -args 1
[[ "$(returned_amount)" == "$no_shares" ]]
call creator "$markets" Redeem -args 1
call trader "$markets" Redeem -args 1
[[ "$(returned_amount)" == 0 ]]
call creator "$markets" WithdrawLP -args 1
curl -fsS "http://$web/r/evenhand/court:case/1" >"$scratch/case.html"
grep -q 'Ruling NO' "$scratch/case.html"
grep -q 'The signed opening report is absent.' "$scratch/case.html"
grep -q '(demo)' "$scratch/case.html"
read_json "$markets.StatsJSON()" | python3 -c '
import json, sys
stats = json.load(sys.stdin)
assert stats == {"markets": 2, "settled": 2}, stats
print(stats)
'
printf 'Both market lifecycles and gnoweb pages verified.\n'
