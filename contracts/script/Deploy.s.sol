// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console2} from "forge-std/Script.sol";
import {TokenA, TokenB} from "../src/Tokens.sol";
import {Faucet} from "../src/Faucet.sol";
import {LiquidityPool} from "../src/LiquidityPool.sol";

contract Deploy is Script {
    function run() external {
        vm.startBroadcast();

        TokenA tokenA = new TokenA();
        TokenB tokenB = new TokenB();
        Faucet faucet = new Faucet(address(tokenA), address(tokenB));
        LiquidityPool pool = new LiquidityPool(address(tokenA), address(tokenB));

        tokenA.transfer(address(faucet), tokenA.MAX_SUPPLY() / 2);
        tokenB.transfer(address(faucet), tokenB.MAX_SUPPLY() / 2);

        vm.stopBroadcast();

        console2.log("TOKEN_A", address(tokenA));
        console2.log("TOKEN_B", address(tokenB));
        console2.log("FAUCET", address(faucet));
        console2.log("POOL", address(pool));
    }
}
