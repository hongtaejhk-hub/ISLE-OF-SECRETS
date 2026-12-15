require("@nomicfoundation/hardhat-ethers");
require("@nomicfoundation/hardhat-chai-matchers");
require("@nomicfoundation/hardhat-verify");
require("dotenv").config();

const accounts = process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [];

module.exports = {
  // KUB mainnet rejects PUSH0 / MCOPY / TSTORE / BASEFEE -> compile for istanbul (Builder Hub rule).
  solidity: {
    version: "0.8.24",
    settings: { optimizer: { enabled: true, runs: 200 }, viaIR: true, evmVersion: "istanbul" },
  },
  networks: {
    hardhat: { hardfork: "berlin" }, // no EIP-1559 locally either, same as KUB mainnet
    localhost: { url: "http://127.0.0.1:8545" },
    kubMainnet: { url: process.env.KUB_RPC || "https://rpc.bitkubchain.io", chainId: 96, accounts },
    kubTestnet: { url: "https://rpc-testnet.bitkubchain.io", chainId: 25925, accounts },
  },
  // KubScan is Blockscout: any API key string works (KUB Docs: verifier blockscout, https://www.kubscan.com/api)
  etherscan: {
    apiKey: { kubMainnet: "kubscan", kubTestnet: "kubscan" },
    customChains: [
      { network: "kubMainnet", chainId: 96, urls: { apiURL: "https://www.kubscan.com/api", browserURL: "https://www.kubscan.com" } },
      { network: "kubTestnet", chainId: 25925, urls: { apiURL: "https://testnet.kubscan.com/api", browserURL: "https://testnet.kubscan.com" } },
    ],
  },
  sourcify: { enabled: false },
};

// Offline compile: LOCAL_SOLC=1 uses the solc npm package instead of downloading the compiler.
if (process.env.LOCAL_SOLC) {
  const { subtask } = require("hardhat/config");
  const { TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD } = require("hardhat/builtin-tasks/task-names");
  subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD, async () => ({
    compilerPath: require.resolve("solc/soljson.js"), isSolcJs: true, version: "0.8.24", longVersion: "0.8.24",
  }));
}
