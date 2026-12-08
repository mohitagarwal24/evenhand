# Contract access and funds

## Markets

| Action | Authority and effects |
| --- | --- |
| `CreateFactMarket`, `CreateJuryMarket` | Direct user call with ugnot. Fixes the text, typed settlement parameters and opening and closing times. The fact creator also funds the observer reward. |
| `Buy` | Direct user call with ugnot before close. Mints complete sets, enforces a minimum share count, accounts for the fee and refunds unspent budget. |
| `Sell` | Debits the immediate caller's shares before close. Burns complete sets, enforces a minimum payout and sends collateral less the fee. |
| `Merge`, `Touch`, `WithdrawLP` | Merge burns the caller's pairs and pays collateral before close. Touch applies the time-based liquidity schedule. Only the creator withdraws fees. |
| `Observe`, `FinalizeFact` | Anyone can submit a qualifying observation before close or finalize NO at or after close. The observer earns the reward, or the creator recovers it if no observation succeeded. |
| `Propose`, `Dispute` | Direct user calls with exact bonds. The challenger must differ from the proposer. The market sends the court a frozen copy of conflicting addresses. |
| `FinalizeJury`, `ForceInvalid` | Permissionless. Carries out an uncontested proposal, applies a qualifying court ruling, or releases an invalid market. Both bonds return when a dispute has no decisive ruling. |
| `Redeem` | Pays the immediate caller once after settlement. The position is cleared before the transfer. |

A decisive majority for INVALID overturns the YES or NO proposal. The challenger recovers its bond and the INVALID majority shares the proposer's bond. If quorum or a strict majority is missing, both parties recover their bonds.

## Court

| Action | Authority and effects |
| --- | --- |
| `Register` | Direct user call with exactly 1 GNOT and an active registered name. |
| `Unregister`, `Withdraw` | Immediate caller's registry record only. Open commitments block leaving. Withdrawal releases the remaining stake after the cooldown. |
| `OpenCase` | Any calling realm can supply its own conflict set, eligibility cutoff, quorum and bounded windows. The case stores the opener and a case-specific commitment domain. |
| `Commit`, `Reveal` | Store one ballot per eligible address. The domain, voter, outcome, reason and salt must match the commitment. Commit eligibility requires registration before the cutoff, an active name and a full stake. |
| `Finalize` | Anyone can finalize after reveal. Non-revealers lose 20% of their remaining stake. A decisive majority receives the penalties. With no majority, penalties stay in the realm as a reserve. |

## Operational limits

- Collateral, fee balances, observer rewards and dispute bonds use separate accounting. Complete-set invariants protect redemption even if floating-point quotes are inaccurate. INVALID rounding can leave less than one ugnot per participating address as dust.
- The market tracks up to 256 holders, with a slot reserved for the creator. The case accepts up to 32 commitments, and conflict copying is bounded. The limits keep later settlement calls tractable and are visible in the source.
- Jurors are eligible by address. The registry cutoff and stake increase the cost of creating voting identities, while the protocol cannot resolve controllers of separate wallets or guarantee independence.
- Block height and account-balance facts must be observed via a successful transaction before close. The platform does not store arbitrary historical snapshots for this realm. A chosen address balance can be influenced by transfers.
- Reveal reasons become public on reveal. Compute the hash offline with a fresh salt. Sending a reason and salt to a node before reveal gives that node the contents even when no transaction is signed.
- Onyx can be reset. The local tests and smoke run support testnet evaluation. Independent code and economic review would be needed before mainnet custody.
