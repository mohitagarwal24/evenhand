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

## Onyx `v1` deployment

The package submission receipts recorded the following gas usage. The initial deposits for the two active realms come from the Onyx `vm/qstorage` query after activation and before the demo markets opened.

| Package | Submission block | Submission gas used | Initial realm storage | Realm deposit |
| --- | ---: | ---: | ---: | ---: |
| `pmamm` | 1,714,048 | 11,489,246 | | |
| `shares` | 1,714,082 | 6,716,523 | | |
| `jury` | 1,714,320 | 9,308,617 | | |
| `court` | 1,714,343 | 23,194,494 | 34,678 bytes | 3,467,800 ugnot |
| `markets` | 1,714,360 | 43,509,002 | 49,830 bytes | 4,983,000 ugnot |

## Signed Onyx walkthrough

These figures come from the signed demo receipts. The storage column shows any new deposit charged on that call. [Demo evidence](demo.md#signed-onyx-evidence)

| Transaction | Gas used | Storage deposit |
| --- | ---: | ---: |
| Create the fact market | 9,796,844 | 753,300 ugnot |
| Buy YES in the fact market | 14,478,218 | 487,400 ugnot |
| Observe the height fact | 8,199,100 | 1,500 ugnot |
| Redeem the winning YES shares | 7,301,732 | 0 ugnot |
| Create the jury market | 9,892,529 | 850,900 ugnot |
| Buy YES in the jury market | 14,895,195 | 491,800 ugnot |
| Sell the entire YES position | 11,066,402 | 48,900 ugnot |
| Buy NO in the jury market | 17,477,254 | 303,100 ugnot |
| Propose YES | 6,994,614 | 11,700 ugnot |
| Challenge and open the court case | 10,559,061 | 918,500 ugnot |
| Seal a vote | 11,719,639–12,227,303 | 74,500–106,000 ugnot |
| Reveal a vote | 6,305,548–6,561,333 | 7,000–11,500 ugnot |
| Finalize the jury market | 14,000,173 | 1,300 ugnot |
| Redeem the winning NO shares | 8,033,331 | 0 ugnot |
