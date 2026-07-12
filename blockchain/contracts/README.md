# Deploying StudyLog to Base Sepolia

This testnet prototype stores only a hash and aggregate session counts on-chain; study notes and chat content stay in the app database.

1. Open [Remix](https://remix.ethereum.org/), create `StudyLog.sol`, and paste in this folder's `StudyLog.sol` source.
2. In **Solidity Compiler**, select compiler `0.8.24` (or compatible 0.8.x) and compile.
3. In **Deploy & Run Transactions**, choose **Injected Provider - MetaMask**. Approve the connection and ensure MetaMask uses **Base Sepolia**.
4. Deploy `StudyLog`, approve the testnet transaction, then copy the contract address.
5. Add it to `.env` and restart the app:

```env
NEXT_PUBLIC_SMART_CONTRACT_ADDRESS=0xYourDeployedContractAddress
SMART_CONTRACT_ADDRESS=0xYourDeployedContractAddress
```

Inspect activity on [Base Sepolia Explorer](https://sepolia-explorer.base.org/).

Never paste a recovery phrase or private key into Remix, the app, or chat. MetaMask signs the deployment itself.
