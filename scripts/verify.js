// Verifies SecretIsles on KubScan (Blockscout) using deployments/<network>.json written by deploy.js.
const hre = require("hardhat");
const d = require(`../deployments/${hre.network.name}.json`);
hre.run("verify:verify", { address: d.game, constructorArguments: [d.usdt, d.ticket, d.revive] })
  .then(() => console.log("Verified:", `${d.explorer}/address/${d.game}`))
  .catch((e) => { console.error(e.message || e); process.exit(1); });
