import {
	useCallback,
	useEffect,
	useMemo,
	useState,
	useSyncExternalStore,
} from "react";
import { isWalletConnectWallet, useWallets } from "../../common/kheopskit";
import { useNativeToken } from "../../hooks/useNativeToken";
import { useWalletAccount } from "../../hooks/useWalletAccount";
import { getChainById } from "../../registry/chains/chains";
import type { ChainId } from "../../registry/chains/types";
import { notifyError } from "../../utils/notifyError";

/** EIP-1193 code 4001 = user rejected the request. */
const isUserRejection = (error: unknown): boolean =>
	typeof error === "object" &&
	error !== null &&
	"code" in error &&
	(error as { code: unknown }).code === 4001;

/**
 * True when the wallet can't switch/add a chain from the dapp — e.g. mobile
 * WalletConnect wallets that don't implement the chain-management RPC methods.
 * Covers JSON-RPC -32601 (method not found), EIP-1193 4200 (unsupported method)
 * and the matching error messages viem surfaces.
 */
const isUnsupportedSwitch = (error: unknown): boolean => {
	if (typeof error !== "object" || error === null) return false;
	const code = "code" in error ? (error as { code: unknown }).code : undefined;
	if (code === -32601 || code === 4200) return true;
	const message =
		"message" in error &&
		typeof (error as { message: unknown }).message === "string"
			? (error as { message: string }).message.toLowerCase()
			: "";
	return (
		message.includes("does not exist") ||
		message.includes("not available") ||
		message.includes("method not found") ||
		message.includes("not supported")
	);
};

type UseTransactionEthereumProps = {
	signer: string | null | undefined;
	chainId: ChainId | null | undefined;
};

export const useTransactionEthereum = ({
	signer,
	chainId,
}: UseTransactionEthereumProps) => {
	const account = useWalletAccount({ id: signer });
	const { wallets } = useWallets();
	const [isSwitchingEthereumNetwork, setIsSwitchingEthereumNetwork] =
		useState(false);
	const [walletChain, setWalletChain] = useState<{
		account: object;
		chainId: number;
	} | null>(null);

	const chain = useMemo(
		() => (chainId ? getChainById(chainId) : null),
		[chainId],
	);

	const isEthereumAccount = account?.platform === "ethereum";
	const nativeToken = useNativeToken({ chain });

	const targetEvmChainId = chain?.evmChainId;

	const readWalletChainId = useCallback(async () => {
		if (account?.platform !== "ethereum" || account.isPlaceholder) return;
		const chainId = await account.client.getChainId();
		setWalletChain((previous) =>
			previous?.account === account && previous.chainId === chainId
				? previous
				: { account, chainId },
		);
	}, [account]);

	useEffect(() => {
		setWalletChain((previous) =>
			previous?.account === account ? previous : null,
		);
		if (account?.platform !== "ethereum" || account.chainId !== undefined)
			return;
		readWalletChainId().catch(() => {});
	}, [account, readWalletChainId]);

	const connectedEvmChainId = useMemo(() => {
		if (account?.platform !== "ethereum") return undefined;
		if (account.chainId !== undefined) return account.chainId;
		return walletChain?.account === account ? walletChain.chainId : undefined;
	}, [account, walletChain]);

	const wallet = wallets.find((w) => w.id === account?.walletId);
	const walletConnect =
		isEthereumAccount &&
		wallet &&
		isWalletConnectWallet(wallet) &&
		!wallet.isPlaceholder
			? wallet.provider
			: null;
	const subscribeToSession = useCallback(
		(onChange: () => void) => {
			walletConnect?.on("session_update", onChange);
			return () => walletConnect?.off("session_update", onChange);
		},
		[walletConnect],
	);
	const needsApproval = useSyncExternalStore(subscribeToSession, () => {
		if (!walletConnect || !targetEvmChainId || !account) return false;
		const targetAccount = `eip155:${targetEvmChainId}:${account.address.toLowerCase()}`;
		return !Object.values(walletConnect.session?.namespaces ?? {}).some(
			({ accounts, methods }) =>
				methods?.includes("eth_sendTransaction") &&
				accounts?.some((id) => id.toLowerCase() === targetAccount),
		);
	});

	const isEthereumNetworkMismatch =
		isEthereumAccount &&
		!account.isPlaceholder &&
		!!targetEvmChainId &&
		(needsApproval || targetEvmChainId !== connectedEvmChainId);

	const onSwitchEthereumNetwork = useCallback(async () => {
		if (
			account?.platform !== "ethereum" ||
			account.isPlaceholder ||
			!targetEvmChainId
		)
			return;

		if (needsApproval) {
			notifyError(
				new Error(
					`Disconnect and reconnect WalletConnect to approve this account on ${chain?.name}.`,
				),
			);
			return;
		}

		try {
			setIsSwitchingEthereumNetwork(true);

			await account.client.switchChain({ id: targetEvmChainId });
		} catch (switchError) {
			if (isUserRejection(switchError)) return;

			if (walletConnect || isUnsupportedSwitch(switchError)) {
				notifyError(
					new Error(
						`Couldn't switch your wallet to ${
							chain?.name ?? "the target network"
						}. Please switch network manually in your wallet, then try again.`,
					),
				);
				return;
			}

			// Injected wallet: chain not recognized — try adding it first.
			try {
				await account.client.request({
					method: "wallet_addEthereumChain",
					params: [
						{
							chainId: `0x${targetEvmChainId.toString(16)}`,
							chainName: chain?.name ?? `Chain ${targetEvmChainId}`,
							rpcUrls: chain?.evmRpcUrl ?? [],
							blockExplorerUrls: chain?.evmBlockExplorers?.length
								? chain.evmBlockExplorers
								: undefined,
							nativeCurrency: {
								name: nativeToken?.symbol ?? "Native Token",
								symbol: nativeToken?.symbol ?? "UNIT",
								decimals: 18, // always 18 on ethereum
							},
						},
					],
				});

				await account.client.switchChain({ id: targetEvmChainId });
			} catch (error) {
				notifyError(error);
			}
		} finally {
			await readWalletChainId().catch(() => {});
			setIsSwitchingEthereumNetwork(false);
		}
	}, [
		account,
		readWalletChainId,
		walletConnect,
		needsApproval,
		chain?.evmBlockExplorers,
		chain?.evmRpcUrl,
		chain?.name,
		nativeToken?.symbol,
		targetEvmChainId,
	]);

	return {
		account,
		chain,
		isEthereumAccount,
		nativeToken,
		isEthereumNetworkMismatch,
		targetEvmChainId,
		connectedEvmChainId,
		onSwitchEthereumNetwork,
		isSwitchingEthereumNetwork,
	};
};
