# Mercato RWA registry on Stellar Mainnet

The registry was created on December 7, 2026 at 01:22:51 UTC in ledger 65,863,884. The factory creates a separate funding pool when an asset is issued.

| Deployment parameter | Verified value |
| --- | --- |
| Registry contract | [CAMERCAWIQULJC3XTMAM2LKYY574LH7TGIZCLXH5FYV3YFDFSVNCW5FN](https://stellar.expert/explorer/public/contract/CAMERCAWIQULJC3XTMAM2LKYY574LH7TGIZCLXH5FYV3YFDFSVNCW5FN) |
| Deployer and registry admin | `GCNN2B23WJT5ZZ25FGK7M6N44SI3S7KUSM6J4GKEHMVN7VDYGC336XPN` |
| Mainnet USDC SAC | `CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75` |
| Registry WASM SHA-256 | `b9eff14c2e44d7a5ec6f365aeaf9b267d1f3f02290131f47057a155f6aecf746` |
| Funding WASM SHA-256 | `eaff077d38d20fd338adf4fc837df20c442cb504045fb9fa604f958ab2a6df8b` |
| Registry deployment salt | `9f30078ad4da257d02cdffeb16c1fa71c25ef5c2f5a4c70564977e5d02d603d4` |

| Confirmed transaction | Fee charged (XLM) |
| --- | ---: |
| [Upload funding WASM](https://stellar.expert/explorer/public/tx/19f3e15f077e1b565f6aff8d30d34dda54218a59bb60edac65d3e10dd7cf696f) | 25.0373254 |
| [Upload registry WASM](https://stellar.expert/explorer/public/tx/3c798560387e38360909bc13aa15aa212727b2527aebcf15966b4ffe086116a3) | 13.8295253 |
| [Create registry](https://stellar.expert/explorer/public/tx/76cf9f7bf63e14f560589570f4a46afc7f7a855dc8bdef383ce4d0a3b793ba56) | 0.0612083 |
| **Total** | **38.9280590** |

Mainnet RPC returned the registry executable hash, admin, funding WASM hash and USDC SAC shown above. The stored asset count was zero, and a read-only simulation of `assets(0, 1)` returned `[]` at ledger 65,863,904.
