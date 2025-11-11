# BlockVote - Decentralized Voting System with Biometric Authentication

This is a secure, decentralized voting application (DApp) built on the Ethereum blockchain with WebAuthn biometric authentication. It provides a transparent and secure way to conduct elections with a rich, user-friendly interface and enhanced security through biometric verification.

## Features

### Core Voting Features
-   **Admin Panel:** The contract deployer has exclusive rights to:
    -   Add new candidates with a **Name, Party, and Image URL**.
    -   Delete candidates.
    -   Set and update the voting start and end times.
    -   View real-time poll results with a visual bar chart.
-   **Voter Panel:** Any user with an Ethereum wallet can:
    -   View candidates in a modern card-based layout.
    -   Cast one vote for their chosen candidate during the election period.
    -   View final poll results with a visual breakdown.

### Biometric Authentication (NEW)
-   **WebAuthn Integration:** Secure biometric authentication using device-native authenticators
    -   Fingerprint authentication (mobile devices, laptops)
    -   Face ID / Face Recognition
    -   Hardware security keys (YubiKey, etc.)
-   **Credential Enrollment:** Voters must enroll their biometric credential before voting
-   **Privacy-First Design:** Raw biometric data never leaves the device
    -   Only cryptographic hashes are stored on the blockchain
    -   Biometric templates remain securely stored in device hardware
-   **Enhanced Security:** Biometric verification required for each vote transaction

### Technical Features
-   **Blockchain Security:** All votes and administrative actions are recorded as immutable transactions on the blockchain.
-   **MetaMask Integration:** Seamless wallet connection for all interactions.
-   **Rich UI:** A polished and responsive interface built with React, TypeScript, and Tailwind CSS.
-   **Type-Safe:** Full TypeScript support with comprehensive error handling.

## Technology Stack

-   **Frontend:** React 19, TypeScript, Tailwind CSS
-   **Blockchain Interaction:** Ethers.js v6
-   **Smart Contract:** Solidity ^0.8.19
-   **Biometric Authentication:** WebAuthn API (Web Authentication)
-   **Development Environment:** Truffle Suite
-   **Local Blockchain:** Ganache
-   **Browser Wallet:** MetaMask

---

## Prerequisites

Before you begin, ensure you have the following installed:

1.  **Node.js & npm:** [Download Node.js](https://nodejs.org/) (v16 or later recommended)
2.  **Truffle Suite:** `npm install -g truffle`
3.  **Ganache:** [Download Ganache](https://trufflesuite.com/ganache/) (a personal blockchain for Ethereum development)
4.  **MetaMask:** [Install MetaMask browser extension](https://metamask.io/)
5.  **Modern Browser:** Chrome, Firefox, Edge, or Safari with WebAuthn support
6.  **HTTPS or Localhost:** WebAuthn requires a secure context (HTTPS or localhost)

---

## 🚀 Quick Setup & Deployment Guide

Follow these steps to get the DApp running locally.

### 1. Set Up Ganache

1.  Open the Ganache application.
2.  Click **"Quickstart"** to start a local Ethereum blockchain.
3.  Keep Ganache running. Note the **RPC SERVER** URL (usually `http://127.0.0.1:7545`).

### 2. Deploy the Smart Contract

1.  **Open a terminal** in your project directory.

2.  **Install project dependencies:**
    ```bash
    npm install
    ```

3.  **Compile the Smart Contract:**
    This command compiles `contracts/Election.sol` and creates an `Election.json` artifact file in a new `/abi` directory at the project root. The frontend will read from here directly.
    ```bash
    truffle compile
    ```

4.  **Deploy to Ganache:**
    This runs the migration script to deploy the `Election` contract.
    ```bash
    truffle migrate --reset
    ```
    After a successful migration, Truffle will output the **contract address**. **Copy this address!**

### 3. Configure the Frontend

1.  **Update Contract Address:**
    Open `constants.ts` and paste the copied contract address into the `ELECTION_CONTRACT_ADDRESS` variable.
    
    ```typescript
    export const ELECTION_CONTRACT_ADDRESS = "0xYourContractAddressHere";
    ```
    
    **That's it! The ABI is now handled automatically.**

### 4. Configure MetaMask

1.  **Connect MetaMask to Ganache:**
    -   Open MetaMask, click the network dropdown, and select "Add Network".
    -   Choose "Add a network manually".
    -   Enter the following:
        -   **Network Name:** Ganache Local
        -   **New RPC URL:** `http://127.0.0.1:7545` (from Ganache)
        -   **Chain ID:** `1337` (or your Ganache network ID)
        -   **Currency Symbol:** ETH
    -   Click "Save".

2.  **Import Ganache Accounts:**
    -   In Ganache, copy the private key of the first account (this is the **Admin** because it deployed the contract).
    -   In MetaMask, click the circle icon > "Import account" and paste the private key.
    -   Repeat for at least one other account (this will be a **Voter**).

### 5. Run the React Application

1.  **Start the development server:**
    ```bash
    npm start
    ```
    or
    ```bash
    npm run dev
    ```

2.  Open your browser to `http://localhost:3000` (or the port shown in the terminal).

### 6. Using the Application

#### Admin View

1.  Ensure MetaMask is connected with the **Admin** account (the first one from Ganache).
2.  Click "Connect Wallet".
3.  You will see the Admin Dashboard to manage candidates and the election.
4.  Admin features:
    -   Add candidates with name, party, and image URL
    -   Delete candidates
    -   Set voting period (start and end times)
    -   View real-time results

#### Voter View

1.  **Enroll Biometric Credential (First Time):**
    -   Switch to a **Voter** account in MetaMask.
    -   Navigate to the **Enroll** page.
    -   Click "🔐 Enroll Biometric" button.
    -   Follow the device prompts to authenticate (fingerprint, face ID, etc.).
    -   Confirm the transaction in MetaMask to register your credential on the blockchain.
    -   ✅ You're now enrolled and ready to vote!

2.  **Cast Your Vote:**
    -   Navigate to the **Vote** page.
    -   Browse the list of candidates.
    -   Click "🔐 Authenticate & Vote" for your chosen candidate.
    -   Authenticate with your biometric credential (fingerprint, face ID, etc.).
    -   Confirm the transaction in MetaMask.
    -   ✅ Your vote has been cast!

> **Note on Voter ID:** In this DApp, a user's unique Ethereum wallet address serves as their secure and anonymous Voter ID. The system prevents double-voting by tracking which addresses have already participated. Additionally, biometric authentication ensures that only the authorized device user can cast votes from that wallet.

---

## 📁 Project Structure

```
blockvote---decentralized-voting-dapp/
├── abi/                          # Contract ABI (generated by Truffle)
│   └── Election.json
├── components/                   # React components
│   ├── AdminDashboard.tsx
│   ├── ConnectWalletButton.tsx
│   ├── Header.tsx
│   ├── LoadingSpinner.tsx
│   ├── ResultsChart.tsx
│   └── UserDashboard.tsx
├── contracts/                    # Smart contracts
│   ├── Election.sol             # Main voting contract with biometric support
│   └── Election.json            # Truffle artifact
├── migrations/                   # Truffle migrations
│   └── 1_deploy_contracts.js
├── src/
│   ├── biometric/               # WebAuthn biometric helpers
│   │   └── webAuthn.ts          # WebAuthn API wrapper functions
│   └── pages/                   # Page components
│       ├── Enroll.tsx           # Biometric enrollment page
│       └── Vote.tsx             # Voting page with biometric auth
├── constants.ts                  # Contract address, ABI loader, and helper functions
├── types.ts                      # TypeScript type definitions
├── App.tsx                       # Main application component
├── index.tsx                     # Application entry point
├── truffle-config.js            # Truffle configuration
├── package.json                  # Project dependencies
└── README.md                     # This file
```

---

## 🔐 Biometric Authentication Details

### How It Works

1. **Enrollment Process:**
   - User creates a WebAuthn credential on their device (fingerprint, face ID, etc.)
   - The credential's `rawId` is hashed using SHA-256
   - The hash is converted to a `bytes32` format for blockchain storage
   - The hash is stored in the smart contract's `credentialHashByVoter` mapping

2. **Voting Process:**
   - Before voting, the user must authenticate with their biometric credential
   - The system verifies the credential locally on the device
   - Only after successful authentication, the vote transaction is sent to the blockchain
   - The smart contract verifies that the voter has a registered credential hash

### Privacy & Security

-   **No Raw Biometric Data:** Raw biometric templates never leave the user's device
-   **Cryptographic Hashes Only:** Only SHA-256 hashes of credential IDs are stored on the blockchain
-   **Device-Level Security:** Biometric data is stored in the device's secure hardware (TPM, Secure Enclave, etc.)
-   **One-Way Transformation:** Hashes cannot be reversed to obtain the original credential ID
-   **Local Authentication:** All biometric verification happens locally on the device

### Smart Contract Functions

-   `registerVoterCredential(bytes32 credentialHash)`: Register a biometric credential hash
-   `isRegisteredVoter(address voter)`: Check if a voter has registered a credential
-   `vote(uint candidateId)`: Cast a vote (requires registered credential)
-   `credentialHashByVoter(address)`: Mapping of voter addresses to credential hashes

---

## 🛠️ Development

### Helper Functions

The `constants.ts` file provides several helper functions for easy integration:

-   `loadContractABI()`: Load contract ABI from Truffle artifacts
-   `getProviderAndSigner()`: Set up ethers.js provider and signer with MetaMask
-   `getContractInstance()`: Create contract instance with signer
-   `formatHexToBytes32()`: Convert hex string to bytes32 format
-   `registerVoterCredentialExample()`: Example enrollment function with error handling
-   `voteExample()`: Example voting function with error handling

### WebAuthn Helper Functions

The `src/biometric/webAuthn.ts` file provides WebAuthn API wrappers:

-   `createCredential()`: Create a new WebAuthn credential (enrollment)
-   `getAssertion()`: Get WebAuthn assertion (authentication)
-   `sha256Hex()`: Compute SHA-256 hash and return hex string
-   `rawIdToBytes32Hex()`: Convert credential rawId to bytes32 hex for blockchain
-   `generateChallenge()`: Generate secure random challenge for WebAuthn

See `USAGE_EXAMPLES.md` for detailed usage examples.

### Running Tests

```bash
# Compile contracts
truffle compile

# Run tests (if available)
truffle test

# Run migrations
truffle migrate --reset
```

### Building for Production

```bash
# Build the React app
npm run build

# Preview production build
npm run preview
```

---

## 📚 Additional Documentation

-   **USAGE_EXAMPLES.md**: Detailed code examples for using the helper functions
-   **Smart Contract**: See `contracts/Election.sol` for contract implementation
-   **WebAuthn Specification**: [W3C WebAuthn](https://www.w3.org/TR/webauthn-2/)

---

## 🔒 Security Considerations

1. **Smart Contract Security:**
   - The contract includes modifiers to ensure only the admin can manage candidates
   - Voting period restrictions prevent voting outside the election window
   - Double-voting prevention through the `voters` mapping
   - Biometric credential requirement for voting

2. **Frontend Security:**
   - All sensitive operations require user confirmation
   - Error handling for user rejections and network issues
   - Input validation for all user inputs
   - Secure WebAuthn API usage

3. **Privacy:**
   - No personal information is stored on the blockchain
   - Wallet addresses are used as anonymous voter IDs
   - Biometric data never leaves the device
   - Only cryptographic hashes are stored on-chain

---

## 🐛 Troubleshooting

### WebAuthn Not Working

-   **Ensure HTTPS or localhost:** WebAuthn requires a secure context
-   **Check browser support:** Use Chrome, Firefox, Edge, or Safari
-   **Device support:** Ensure your device has biometric capabilities (fingerprint, face ID, etc.)
-   **Check browser permissions:** Allow the site to access authentication devices

### MetaMask Connection Issues

-   **Check network:** Ensure MetaMask is connected to the correct network (Ganache Local)
-   **Refresh page:** Sometimes a page refresh resolves connection issues
-   **Check account:** Ensure the correct account is selected in MetaMask

### Contract Deployment Issues

-   **Check Ganache:** Ensure Ganache is running
-   **Check network ID:** Ensure the network ID in MetaMask matches Ganache
-   **Check contract address:** Verify the contract address in `constants.ts` is correct

### Transaction Failures

-   **Check gas:** Ensure you have enough ETH in your account for gas fees
-   **Check election status:** Ensure voting is active (admin must set voting period)
-   **Check enrollment:** Ensure you've enrolled your biometric credential before voting
-   **Check contract address:** Verify the contract address is correct

---

## 📝 License

This project is licensed under the UNLICENSED license.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📧 Support

For issues and questions, please open an issue on the GitHub repository.

---

## 🙏 Acknowledgments

-   Ethereum Foundation for the Ethereum platform
-   Truffle Suite for development tools
-   MetaMask for wallet integration
-   W3C for WebAuthn specification
