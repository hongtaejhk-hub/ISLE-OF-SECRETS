const { ethers } = require("ethers");
(async () => {
 const p = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
 const cfg = require("../deployments/localhost.json");
 const s = await p.getSigner(0);
 const u = new ethers.Contract(cfg.usdt, ["function mint(address,uint256)"], s);
 await (await u.mint("0x70997970C51812dc3A010C7d01b50e0d17dc79C8", 5_000_000n)).wait();
 console.log("funded");
})();
