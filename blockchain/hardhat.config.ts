import { network } from "hardhat";

async function main() {
    const { ethers } = await network.connect();

    const registry = await ethers.getContractAt(
        "AegisIDRegistry",
        "0x5FbDB2315678afecb367f032d93F642f64180aa3"
    );

    networks: {
        localhost: {
            type: "http",
            chainType: "l1",
            url: "http://127.0.0.1:8545",
        },
    },
});