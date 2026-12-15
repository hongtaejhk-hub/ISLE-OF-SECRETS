# AI Arcade 2026: Builder Hub digest

Source: https://builder-hub-three.vercel.app/llms-full.txt (fetched 2026-12-15 10:28 ICT).
This is a condensed digest of the facts, not a copy of the page.

## Event
- 15 Dec 2026, FYI Center, Bangkok. Teams of 1–3, one entry per team.
- Brief: build a playable game on KUB Chain with AI help, any genre. The game itself does not need to use AI.
- **The entry must run on KUB Mainnet.** tKUB/testnet is only for development.
- Schedule: 09:30 keynote · 09:45 challenge reveal · 12:30 build & mentor · **17:40 submissions close** · 18:00 final 30 announced, pitches · 20:30 awards.

## Judging (max 1,500)
- Base (1,000): KUB On-Chain Design & Utility 350 · Gameplay & Fun 250 · AI-Assisted Build & Technical Execution 250 · UX & Live Demo 150.
- Bonuses (only count once all base items are in place): Partner Integration Booster +500 · Solana Cross-Chain +250 · USDT In-Game Utility +250.
- Prizes: 10,000 / 6,000 / 4,000 THB plus ElevenLabs rewards.

## KUB settings
- Mainnet: chainId 96, RPC https://rpc.bitkubchain.io (fallback https://rpc.kubchain.io), explorer https://www.kubscan.com.
- Legacy (type 0) transactions only, gasPrice from eth_gasPrice (≈30 gwei on 2026-12-09). Don't hard-code it.
- Compile with evmVersion "istanbul". Mainnet rejects PUSH0, MCOPY, TSTORE, BASEFEE.
- Hardhat 2 with hardhat-toolbox@5. Pin @openzeppelin/contracts@5.0.2 (newer versions use MCOPY).
- Testnet: chainId 25925, RPC https://rpc-testnet.bitkubchain.io, explorer testnet.kubscan.com, faucet faucet.kubchain.com. Testnet accepts new opcodes, so passing there does not prove mainnet works.
- Public RPC rate limit: HTTP 403 "error code: 1006". Poll every 10–15 s, batch with Multicall3 0xcA11bde05977b3631167028862bE2a173976CA11, back off on 403/429.
- KUB Wallet accounts are smart accounts. Message signatures are ERC-1271, so ecrecover and SIWE fail: design around transactions. WalletConnect eth_sendTransaction works on mainnet only. EIP-6963 rdns "com.kubwallet". CSP must allow wss://relay.walletconnect.org and https://verify.walletconnect.org.

## Mainnet addresses
- USDT (bridged) 0x21CdC3706B8C7B1836Df0E533Dd884069521350B, 6 decimals (kUSDT is a different, 18-decimal token).
- KKUB 0x67eBD850304c70d983B2d1b93ea79c7CD6c3F6b5 · KKUB Unwrapper 0xff76DD8086428EBC4Ed1b14B0e56E95eDc46a315 (use this, not KKUB.withdraw).
- KUBLERX V3: Factory 0xD679d310008A2595B8d3DeB83bb93EB23F9b0942 · SwapRouter 0x6A37687F06780ee8B1b8634b7f7c053cCc58672a · QuoterV2 0x63661462C66f13eD121f394Dc57726c1c33672de · PositionManager 0xA8fa5d2774f850Fba2bC572e38b1dB340233e837.
- Launchpads: Durian.fun V5 0xE3861e300043d8c20A927340cbA6379D0BECb793 · tougue.Launch 0xf241dc5f05A711E4b53Bc436BC95f699b0391381 · Junoswap Launchpad 0x65F6EC30A9E70822721585f6Bba15c40c2F8ab4e.
- Durian Entropy (randomness, mainnet only) 0xa32236611eC11980B1F15760eB3432f7e25EFdC8, keeper keeper-v21.durianfun.xyz.
- Swaps: amountOutMinimum = quote minus slippage (never 0); use the SwapRouter ABI that has deadline in the struct.

## Submission checklist
- Team name and contact.
- Game: name, one-line pitch, description, genre, 16:9 cover, 1–3 screenshots.
- Links: playable game URL (must work on mobile), public source repo, demo video under 3 min, KUB Developer Center project link (developers.kubchain.com), optional pitch deck.
- On mainnet: contract address, one game tx hash, explanation of what is on-chain and why.
- AI use: tools used and what AI helped build.
- Optional bonus: Solana feature + proof, USDT feature + USDT tx hash on KUB.
- Editable until 17:40.

## Pitch (final 30)
Hook → live demo of one round → open a tx on KubScan → built with AI → Solana/USDT bonus → what's next.
Prep: backup video, tabs open, demo wallet funded with KUB + USDT, logged in, hotspot, timed rehearsal.
