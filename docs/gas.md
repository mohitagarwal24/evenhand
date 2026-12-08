# Local transaction measurements

These are `GAS USED` readings from the initial signed gnodev smoke run on Gno v1.8.1. The sample used two markets, one trader, two revealing jurors and one recused juror. The amounts describe that fixture and include transaction overhead. Onyx fees, storage and larger jury loads require separate measurements.

| Signed transaction | Gas used, rounded |
| --- | ---: |
| Create fact market | 9.45M |
| Create jury market | 9.71M |
| Buy | 13.91M–14.43M |
| Sell | 10.68M |
| Observe height fact | 7.85M |
| Propose a ruling | 6.79M |
| Open a case by disputing | 10.25M |
| Seal a juror's vote | 11.21M–11.74M |
| Reveal | 6.22M–6.29M |
| Finalize a disputed market and pay bonds | 13.70M |
| Redeem | 7.23M–7.69M |
| Withdraw creator fees | 6.20M |

Reproduce with `./scripts/smoke-local.sh`.
