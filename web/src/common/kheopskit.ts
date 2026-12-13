import {
	type AccountOf,
	isInjectedWallet,
	isWalletConnectWallet,
	type WalletConnectWallet,
	type WalletOf,
} from "@kheopskit/core";
import { ethereum } from "@kheopskit/core/ethereum";
import { polkadot } from "@kheopskit/core/polkadot";
import { walletConnect } from "@kheopskit/core/walletconnect";
import { createKheopskit } from "@kheopskit/react";
import { getChainById } from "../registry/chains/chains";
import type { ChainIdAssetHub } from "../registry/chains/types";
import { WALLET_CONNECT_PROJECT_ID } from "./constants";

const ethereumNetwork = (id: ChainIdAssetHub) => {
	const chain = getChainById(id);
	return {
		caipNetworkId: `eip155:${chain.evmChainId}` as const,
		rpcUrl: chain.evmRpcUrl[0],
	};
};

const platforms = [polkadot(), ethereum()] as const;

export const { KheopskitProvider, useWallets, useWallet } = createKheopskit({
	platforms,
	appName: "Kheopswap",
	autoReconnect: true,
	walletConnect: WALLET_CONNECT_PROJECT_ID
		? walletConnect({
				projectId: WALLET_CONNECT_PROJECT_ID,
				metadata: {
					name: "Kheopswap",
					description: "Decentralized Exchange for Polkadot Asset Hub",
					url: window.location.origin,
					icons: [`${window.location.origin}/img/tokens/KHEOPS.svg`],
				},
				networks: [
					{ caipNetworkId: "polkadot:68d56f15f85d3136970ec16946040bc1" },
					{ caipNetworkId: "polkadot:48239ef607d7928874027a43a6768920" },
					{ caipNetworkId: "polkadot:67f9723393ef76214df0118c34bbbd3d" },
					{ caipNetworkId: "polkadot:d6eec26135305a8ad257a20d00335728" },
					ethereumNetwork("pah"),
					ethereumNetwork("kah"),
					ethereumNetwork("wah"),
					ethereumNetwork("pasah"),
				],
			})
		: undefined,
	debug: false,
});

/** Account union precise to the configured platforms (polkadot + ethereum). */
export type WalletAccount = AccountOf<(typeof platforms)[number]>;
/**
 * Wallet union precise to the configured platforms: each platform's injected
 * wallets plus the single, platform-less WalletConnect connector.
 */
export type Wallet = WalletOf<(typeof platforms)[number]> | WalletConnectWallet;
export type { PolkadotAccount } from "@kheopskit/core/polkadot";

export { isInjectedWallet, isWalletConnectWallet };
