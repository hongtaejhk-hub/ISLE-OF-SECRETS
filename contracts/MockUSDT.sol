// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice Local development only. On KUB mainnet the game uses real USDT
/// 0x21CdC3706B8C7B1836Df0E533Dd884069521350B (6 decimals).
contract MockUSDT is ERC20 {
    constructor() ERC20("Mock Tether USD", "USDT") {}
    function decimals() public pure override returns (uint8) { return 6; }
    function faucet() external { _mint(msg.sender, 100e6); }
    function mint(address to, uint256 amount) external { _mint(to, amount); }
}
