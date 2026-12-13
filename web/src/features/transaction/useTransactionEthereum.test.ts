import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getChainById } from "../../registry/chains/chains";
import { notifyError } from "../../utils/notifyError";
import { useTransactionEthereum } from "./useTransactionEthereum";

const wallet = vi.hoisted(() => ({
	listeners: new Set<() => void>(),
	chainId: undefined as number | undefined,
	reportedChainId: 1,
	isPlaceholder: false,
	report: 0,
	session: undefined as
		| { namespaces: Record<string, { accounts: string[]; methods: string[] }> }
		| undefined,
	getChainId: vi.fn(async () => wallet.reportedChainId),
	switchChain: vi.fn(async () => {}),
	request: vi.fn(async () => null),
}));

vi.mock("../../hooks/useWalletAccount", () => {
	const accounts = new Map<string, object>();
	return {
		useWalletAccount: () => {
			const key = `${wallet.chainId}:${wallet.isPlaceholder}:${wallet.report}`;
			if (!accounts.has(key))
				accounts.set(key, {
					id: "ethereum:0x1",
					platform: "ethereum",
					address: "0x1111111111111111111111111111111111111111",
					chainId: wallet.chainId,
					walletId: "wallet",
					isPlaceholder: wallet.isPlaceholder,
					client: {
						getChainId: wallet.getChainId,
						switchChain: wallet.switchChain,
						request: wallet.request,
					},
				});
			return accounts.get(key);
		},
	};
});

const provider = {
	get session() {
		return wallet.session;
	},
	on: (event: string, listener: () => void) => {
		if (event === "session_update") wallet.listeners.add(listener);
	},
	off: (event: string, listener: () => void) => {
		if (event === "session_update") wallet.listeners.delete(listener);
	},
};

vi.mock("../../common/kheopskit", () => ({
	useWallets: () => ({
		wallets: wallet.session
			? [{ id: "wallet", type: "walletconnect", provider }]
			: [],
	}),
	isWalletConnectWallet: (w: { type: string }) => w.type === "walletconnect",
}));

vi.mock("../../utils/notifyError", () => ({ notifyError: vi.fn() }));

vi.mock("../../hooks/useNativeToken", () => ({
	useNativeToken: () => ({ symbol: "DOT" }),
}));

const renderEthereum = (chainId: "pah" | "kah" | "wah" = "pah") =>
	renderHook(() => useTransactionEthereum({ signer: "ethereum:0x1", chainId }));

const targetChainId = () => getChainById("pah").evmChainId;

describe("useTransactionEthereum network mismatch", () => {
	beforeEach(() => {
		wallet.chainId = undefined;
		wallet.reportedChainId = 1;
		wallet.isPlaceholder = false;
		wallet.report = 0;
		wallet.getChainId.mockClear();
		wallet.switchChain.mockClear();
	});

	it("treats a wallet that has not reported its chain as a mismatch", async () => {
		const { result } = renderEthereum();
		expect(result.current.targetEvmChainId).toBeTypeOf("number");
		expect(result.current.isEthereumNetworkMismatch).toBe(true);
		await waitFor(() => expect(wallet.getChainId).toHaveBeenCalled());
		expect(result.current.isEthereumNetworkMismatch).toBe(true);
	});

	it("reads the chain from the wallet when it has not reported one", async () => {
		wallet.reportedChainId = targetChainId();
		const { result } = renderEthereum();
		await waitFor(() =>
			expect(result.current.isEthereumNetworkMismatch).toBe(false),
		);
		expect(result.current.connectedEvmChainId).toBe(wallet.reportedChainId);
	});

	it("forgets the read chain when the wallet reports no chain again", async () => {
		wallet.reportedChainId = targetChainId();
		const { result, rerender } = renderEthereum();
		await waitFor(() =>
			expect(result.current.isEthereumNetworkMismatch).toBe(false),
		);

		wallet.reportedChainId = 1;
		wallet.report = 1;
		rerender();
		expect(result.current.connectedEvmChainId).toBeUndefined();
		expect(result.current.isEthereumNetworkMismatch).toBe(true);
		await waitFor(() => expect(result.current.connectedEvmChainId).toBe(1));
		expect(result.current.isEthereumNetworkMismatch).toBe(true);
	});

	it("rereads the chain after a switch", async () => {
		const { result } = renderEthereum();
		await waitFor(() => expect(wallet.getChainId).toHaveBeenCalled());
		expect(result.current.isEthereumNetworkMismatch).toBe(true);

		wallet.reportedChainId = targetChainId();
		await act(() => result.current.onSwitchEthereumNetwork());

		expect(wallet.switchChain).toHaveBeenCalledWith({
			id: wallet.reportedChainId,
		});
		expect(result.current.isEthereumNetworkMismatch).toBe(false);
	});

	it("matches a wallet on the target chain", () => {
		wallet.chainId = targetChainId();
		expect(renderEthereum().result.current.isEthereumNetworkMismatch).toBe(
			false,
		);
	});

	it("flags a wallet on another chain", () => {
		wallet.chainId = 1;
		expect(renderEthereum().result.current.isEthereumNetworkMismatch).toBe(
			true,
		);
	});

	it("does not flag a placeholder account", () => {
		wallet.isPlaceholder = true;
		expect(renderEthereum().result.current.isEthereumNetworkMismatch).toBe(
			false,
		);
		expect(wallet.getChainId).not.toHaveBeenCalled();
	});
});

describe("useTransactionEthereum adding the network to the wallet", () => {
	beforeEach(() => {
		wallet.chainId = 1;
		wallet.isPlaceholder = false;
		wallet.request.mockClear();
		wallet.switchChain
			.mockReset()
			.mockRejectedValueOnce(new Error("Unrecognized chain"));
	});

	it("sends the chain's block explorer", async () => {
		const { result } = renderEthereum("kah");
		await act(() => result.current.onSwitchEthereumNetwork());

		expect(wallet.request).toHaveBeenCalledWith({
			method: "wallet_addEthereumChain",
			params: [
				expect.objectContaining({
					blockExplorerUrls: ["https://blockscout-kusama.polkadot.io/"],
				}),
			],
		});
	});

	it("leaves out the block explorers of a chain that has none", async () => {
		const { result } = renderEthereum("wah");
		await act(() => result.current.onSwitchEthereumNetwork());

		expect(wallet.request).toHaveBeenCalledWith({
			method: "wallet_addEthereumChain",
			params: [
				expect.not.objectContaining({ blockExplorerUrls: expect.anything() }),
			],
		});
	});
});

describe("WalletConnect Ethereum networks", () => {
	const address = "0x1111111111111111111111111111111111111111";
	const session = (accounts: string[], methods = ["eth_sendTransaction"]) => ({
		namespaces: { eip155: { accounts, methods } },
	});

	beforeEach(() => {
		wallet.chainId = 1;
		wallet.isPlaceholder = false;
		wallet.switchChain.mockReset();
		wallet.request.mockClear();
		vi.mocked(notifyError).mockClear();
		wallet.session = session([`eip155:${targetChainId()}:${address}`]);
	});

	afterEach(() => {
		cleanup();
		wallet.session = undefined;
	});

	it("switches approved networks through the account client", async () => {
		const { result } = renderEthereum();
		await act(() => result.current.onSwitchEthereumNetwork());
		expect(wallet.switchChain).toHaveBeenCalledWith({
			id: result.current.targetEvmChainId,
		});
		expect(wallet.request).not.toHaveBeenCalled();
		expect(notifyError).not.toHaveBeenCalled();
	});

	it("asks to reconnect when only another account can use the target network", async () => {
		wallet.chainId = targetChainId();
		wallet.session = session([
			`eip155:1:${address}`,
			`eip155:${wallet.chainId}:0x2222222222222222222222222222222222222222`,
		]);
		const { result } = renderEthereum();
		expect(result.current.isEthereumNetworkMismatch).toBe(true);
		await act(() => result.current.onSwitchEthereumNetwork());
		expect(wallet.switchChain).not.toHaveBeenCalled();
		expect(wallet.request).not.toHaveBeenCalled();
		expect(notifyError).toHaveBeenCalledWith(
			expect.objectContaining({
				message: expect.stringMatching(/reconnect.*Polkadot Asset Hub/i),
			}),
		);
	});

	it("requires transaction approval even when the wallet reports the right chain", () => {
		wallet.chainId = targetChainId();
		wallet.session = session(
			[`eip155:${wallet.chainId}:${address}`],
			["personal_sign"],
		);
		expect(renderEthereum().result.current.isEthereumNetworkMismatch).toBe(
			true,
		);
	});

	it("tracks permission changes without an account or network change", () => {
		wallet.chainId = targetChainId();
		const accounts = [`eip155:${wallet.chainId}:${address}`];
		const { result, unmount } = renderEthereum();
		const update = (methods: string[]) =>
			act(() => {
				wallet.session = session(accounts, methods);
				for (const listener of wallet.listeners) listener();
			});
		expect(result.current.isEthereumNetworkMismatch).toBe(false);
		update(["personal_sign"]);
		expect(result.current.isEthereumNetworkMismatch).toBe(true);
		update(["eth_sendTransaction"]);
		expect(result.current.isEthereumNetworkMismatch).toBe(false);
		unmount();
		expect(wallet.listeners.size).toBe(0);
	});

	it("never asks WalletConnect to add a network after a failed switch", async () => {
		wallet.switchChain.mockRejectedValueOnce(new Error("Switch failed"));
		const { result } = renderEthereum();
		await act(() => result.current.onSwitchEthereumNetwork());
		expect(wallet.request).not.toHaveBeenCalled();
		expect(notifyError).toHaveBeenCalledOnce();
	});

	it("leaves a rejected switch alone", async () => {
		wallet.switchChain.mockRejectedValueOnce({ code: 4001 });
		const { result } = renderEthereum();
		await act(() => result.current.onSwitchEthereumNetwork());
		expect(wallet.request).not.toHaveBeenCalled();
		expect(notifyError).not.toHaveBeenCalled();
	});
});
