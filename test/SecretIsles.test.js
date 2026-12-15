const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SecretIsles", function () {
  let usdt, game, owner, a, b, addr;
  const H = (id, code) => ethers.solidityPackedKeccak256(["address", "uint16", "string"], [addr, id, code]);
  beforeEach(async () => {
    [owner, a, b] = await ethers.getSigners();
    usdt = await (await ethers.getContractFactory("MockUSDT")).deploy();
    game = await (await ethers.getContractFactory("SecretIsles")).deploy(await usdt.getAddress(), 100000, 50000);
    addr = await game.getAddress();
    const sp = (id, kind, rarity, points, island, sol, tick, name) => ({ id, codeHash: H(id, "code" + id), kind, rarity, points, island, needSolana: sol, needTicket: tick, name });
    await game.addSpots([sp(1, 0, 0, 10, 0, false, false, "Old Compass"), sp(10, 0, 2, 50, 5, true, false, "Solana Prism"),
      sp(11, 1, 2, 80, 6, false, true, "Ghost Seal"), sp(12, 2, 3, 150, 6, false, true, "Heart of the Isles")]);
    for (const w of [a, b]) { await usdt.connect(w).faucet(); await usdt.connect(w).approve(addr, ethers.MaxUint256); }
  });

  it("claims treasure, first finder scores double, mints relic with on-chain art", async () => {
    await expect(game.connect(a).claim([1], ["code1"])).to.emit(game, "Found");
    expect(await game.score(a.address)).to.equal(20);
    await game.connect(b).claim([1], ["code1"]);
    expect(await game.score(b.address)).to.equal(10);
    expect((await game.getSpot(1)).first).to.equal(a.address);
    const uri = await game.tokenURI(1);
    const json = JSON.parse(Buffer.from(uri.split(",")[1], "base64").toString());
    expect(json.name).to.match(/Old Compass/);
    expect(json.attributes[3].value).to.equal("yes");
  });

  it("rejects wrong code and double claim", async () => {
    await expect(game.connect(a).claim([1], ["nope"])).to.be.revertedWith("wrong code");
    await game.connect(a).claim([1], ["code1"]);
    await expect(game.connect(a).claim([1], ["code1"])).to.be.revertedWith("already found");
  });

  it("gates Solana isle behind a linked Solana wallet", async () => {
    await expect(game.connect(a).claim([10], ["code10"])).to.be.revertedWith("link Solana first");
    await game.connect(a).linkSolana("9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin", "0x" + "11".repeat(64));
    expect(await game.balanceOf(a.address)).to.equal(1); // cross-chain relic
    await game.connect(a).claim([10], ["code10"]);
  });

  it("USDT ticket + revive feed the pot; legendary finder wins 80%", async () => {
    await expect(game.connect(a).claim([11], ["code11"])).to.be.revertedWith("ferry ticket required");
    await game.connect(a).buyTicket();
    await game.connect(b).buyTicket();
    await game.connect(b).revive();
    expect(await game.pot()).to.equal(250000);
    const before = await usdt.balanceOf(a.address);
    await expect(game.connect(a).claim([11, 12], ["code11", "code12"])).to.emit(game, "LegendWon").withArgs(a.address, 200000);
    expect((await usdt.balanceOf(a.address)) - before).to.equal(200000);
    expect(await game.pot()).to.equal(50000);
    await game.connect(b).claim([12], ["code12"]); // no second payout
    expect(await game.pot()).to.equal(50000);
    const [who] = await game.leaderboard();
    expect(who[0]).to.equal(a.address);
  });
});
