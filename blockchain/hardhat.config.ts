import { network } from "hardhat";

async function main() {
    const { ethers } = await network.connect();

    solidity: {

    networks: {
        localhost: {
            type: "http",
            chainType: "l1",
            url: "http://127.0.0.1:8545",
        },
    },
});