import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Token, TokenId } from "../../registry/tokens/types";
import { getAmmOutput, getMinAmountOut } from "../../utils/ammMath";
import { plancksToTokens } from "../../utils/plancks";
import { getAmmPath } from "./routes/ammPath";
import type { AmmSwapRoute } from "./routes/swapRoute";
import { useSwapPricing } from "./useSwapPricing";

const USER_ADDRESS = "5UserAddress";
const DOT = "native::pah";
const USDC = "asset::pah::1337";
const USDT = "asset::pah::1984";
const HYDRATION_DOT = "hydration-asset::hydration::5";

// mutable per-test fixture, referenced by the hoisted vi.mock factories
const fixture = vi.hoisted(() => ({
	pools: {} as Record<string, [bigint, bigint] | null>,
	isLoadingReserves: false,
	lpFees: {} as Record<string, number>,
	balances: {} as Record<string, bigint | undefined>,
	appFeeCanReceive: { canReceive: false } as {
		canReceive: boolean;
		reason?: string;
	},
	recipientCanReceive: { canReceive: true } as {
		canReceive: boolean;
		reason?: string;
	},
	slippage: 0.01,
	receivingAddresses: [] as (string | undefined)[],
}));

const TOKENS: Record<string, { decimals: number; symbol: string }> = {
	[DOT]: { decimals: 10, symbol: "DOT" },
	[USDC]: { decimals: 6, symbol: "USDC" },
	[USDT]: { decimals: 6, symbol: "USDT" },
	[HYDRATION_DOT]: { decimals: 10, symbol: "DOT" },
};

vi.mock("../../common/constants", async (importOriginal) => ({
	...(await importOriginal<object>()),
	APP_FEE_ADDRESS: "5AppFeeAddress",
	APP_FEE_PERCENT: 0.3,
}));

vi.mock("../../state/relay", () => ({
	useRelayChains: () => ({ assetHub: { id: "pah" } }),
}));

vi.mock("../../hooks/useTokensByChainId", () => ({
	useTokensByChainId: () => ({ data: {}, isLoading: false }),
}));

vi.mock("../../hooks/usePoolsByChainId", () => ({
	usePoolsByChainId: () => ({ data: [], isLoading: false }),
}));

vi.mock("../../hooks/usePoolSupplies", () => ({
	usePoolSupplies: () => ({ data: [] }),
}));

vi.mock("../../hooks/useSetting", () => ({
	useSetting: () => [fixture.slippage, vi.fn()],
}));

vi.mock("../../hooks/usePoolReservesByTokenIds", () => ({
	usePoolReservesByTokenIds: ({
		tokenId1,
		tokenId2,
	}: {
		tokenId1: TokenId | undefined;
		tokenId2: TokenId | undefined;
	}) => {
		const pool = `${tokenId1}/${tokenId2}`;
		const reserves = tokenId1 && tokenId2 ? fixture.pools[pool] : undefined;
		return {
			data: reserves,
			lpFee: reserves && (fixture.lpFees[pool] ?? 3000),
			isLoading: fixture.isLoadingReserves,
		};
	},
}));

vi.mock("../../hooks/useToken", () => ({
	useToken: ({ tokenId }: { tokenId: TokenId | null | undefined }) => ({
		data:
			tokenId && TOKENS[tokenId]
				? ({ id: tokenId, ...TOKENS[tokenId] } as unknown as Token)
				: null,
		isLoading: false,
	}),
}));

vi.mock("../../hooks/useBalance", () => ({
	useBalance: ({ tokenId }: { tokenId: TokenId | null | undefined }) => ({
		data: tokenId ? fixture.balances[tokenId] : undefined,
		isLoading: false,
	}),
}));

vi.mock("../../hooks/useExistentialDeposit", () => ({
	useExistentialDeposit: () => ({ data: 100n, isLoading: false }),
}));

vi.mock("../../hooks/useCanAccountReceive", () => ({
	useCanAccountReceive: ({ address }: { address: string | undefined }) => {
		fixture.receivingAddresses.push(address);
		return {
			data:
				address === "5AppFeeAddress"
					? fixture.appFeeCanReceive
					: fixture.recipientCanReceive,
			isLoading: false,
		};
	},
}));

// real pool numbers from the Permill LPFee bug report (#79)
const RESERVE_DOT = 7_842_000_000_000n; // 784.2 DOT (10 decimals)
const RESERVE_USDC = 663_200_000n; // 663.2 USDC (6 decimals)
const FOUR_DOT = 40_000_000_000n;

const RESERVE_DOT_USDT = 10_000_000_000_000n;
const RESERVE_USDT = 850_000_000n;
const TEN_USDC = 10_000_000n;

const getAmmRoute = (
	tokenIdIn: TokenId,
	tokenIdOut: TokenId,
): AmmSwapRoute => ({
	kind: "amm-swap",
	chainId: "pah",
	tokenIdIn,
	tokenIdOut,
	path: getAmmPath(tokenIdIn, tokenIdOut, DOT),
});

const renderPricing = (amountIn = "4", route = getAmmRoute(DOT, USDC)) =>
	renderHook(() =>
		useSwapPricing({
			tokenIdIn: route.tokenIdIn,
			route,
			amountIn,
			accountAddress: USER_ADDRESS,
		}),
	).result.current;

beforeEach(() => {
	fixture.pools = {
		[`${DOT}/${USDC}`]: [RESERVE_DOT, RESERVE_USDC],
		[`${USDC}/${DOT}`]: [RESERVE_USDC, RESERVE_DOT],
		[`${DOT}/${USDT}`]: [RESERVE_DOT_USDT, RESERVE_USDT],
	};
	fixture.isLoadingReserves = false;
	fixture.lpFees = {};
	fixture.balances = { [DOT]: 1_000_000_000_000n, [USDC]: 0n };
	fixture.appFeeCanReceive = { canReceive: false };
	fixture.recipientCanReceive = { canReceive: true };
	fixture.slippage = 0.01;
	fixture.receivingAddresses = [];
});

describe("useSwapPricing", () => {
	it("computes the AMM output from reserves and a Permill LPFee", () => {
		const result = renderPricing();

		const expected = getAmmOutput(
			FOUR_DOT,
			RESERVE_DOT,
			RESERVE_USDC,
			3000,
		).amountOut;

		expect(result.totalIn).toBe(FOUR_DOT);
		expect(result.swapPlancksOut).toBe(expected);
		expect(result.swapPlancksOut).toBeGreaterThan(0n);
		expect(result.amountOut).toBe(plancksToTokens(expected, 6));
	});

	it("applies the slippage setting to compute minPlancksOut", () => {
		fixture.slippage = 0.005;
		const result = renderPricing();

		expect(result.minPlancksOut).toBe(
			// biome-ignore lint/style/noNonNullAssertion: asserted above
			getMinAmountOut(result.swapPlancksOut!, 0.005),
		);
		// biome-ignore lint/style/noNonNullAssertion: asserted above
		expect(result.minPlancksOut!).toBeLessThan(result.swapPlancksOut!);
	});

	it("splits the app commission from the input when the fee account can receive it", () => {
		fixture.appFeeCanReceive = { canReceive: true };
		const result = renderPricing();

		const expectedFee = (FOUR_DOT * 3_000n) / 1_000_000n; // 0.3%
		expect(result.appCommission).toBe(expectedFee);
		expect(result.swapPlancksIn).toBe(FOUR_DOT - expectedFee);
		expect(result.swapPlancksOut).toBe(
			getAmmOutput(FOUR_DOT - expectedFee, RESERVE_DOT, RESERVE_USDC, 3000)
				.amountOut,
		);
	});

	it("swaps the full input without commission when the fee account cannot receive it", () => {
		fixture.appFeeCanReceive = { canReceive: false };
		const result = renderPricing();

		expect(result.appCommission).toBe(0n);
		expect(result.swapPlancksIn).toBe(FOUR_DOT);
	});

	it("sends a Hydration input whole, without watching the fee account on Hydration", () => {
		fixture.appFeeCanReceive = { canReceive: true };
		const result = renderHook(() =>
			useSwapPricing({
				tokenIdIn: HYDRATION_DOT,
				route: null,
				amountIn: "4",
				accountAddress: USER_ADDRESS,
			}),
		).result.current;

		expect(result.appCommission).toBe(0n);
		expect(result.swapPlancksIn).toBe(FOUR_DOT);
		expect(fixture.receivingAddresses).not.toContain("5AppFeeAddress");
	});

	it("leaves the service fee and the pool fee out of the price impact", () => {
		fixture.appFeeCanReceive = { canReceive: true };
		const result = renderPricing("0.1");

		expect(result.appCommission).toBeGreaterThan(0n);
		expect(result.priceImpact).toBeGreaterThan(-0.0002);
		expect(result.priceImpact).toBeLessThan(-0.0001);
	});

	it("flags an insufficient balance", () => {
		fixture.balances = { [DOT]: 10n, [USDC]: 0n };
		const result = renderPricing();

		expect(result.hasInsufficientBalance).toBe(true);
	});

	it("reports insufficient liquidity for an empty pool", () => {
		fixture.pools[`${DOT}/${USDC}`] = [0n, 0n];
		const result = renderPricing();

		expect(result.pathQuote.liquidity).toEqual({ status: "no-liquidity" });
		expect(result.outputErrorMessage).toBe("Insufficient liquidity");
	});

	it("reports a missing pool once reserves are done loading", () => {
		fixture.pools[`${DOT}/${USDC}`] = null;
		const result = renderPricing();

		expect(result.pathQuote.liquidity).toEqual({ status: "no-pool" });
		expect(result.outputErrorMessage).toBe("Liquidity pool not found");
	});

	it("waits for the pools before reporting a missing one", () => {
		fixture.pools[`${DOT}/${USDC}`] = null;
		fixture.isLoadingReserves = true;
		const result = renderPricing();

		expect(result.outputErrorMessage).toBeNull();
		expect(result.isLoadingAmountOut).toBe(true);
	});

	it("quotes two assets through DOT along both pools", () => {
		fixture.slippage = 0.005;
		const result = renderPricing("10", getAmmRoute(USDC, USDT));

		const toDot = getAmmOutput(TEN_USDC, RESERVE_USDC, RESERVE_DOT, 3000);
		const toUsdt = getAmmOutput(
			toDot.amountOut,
			RESERVE_DOT_USDT,
			RESERVE_USDT,
			3000,
		);

		expect(result.swapPlancksOut).toBe(toUsdt.amountOut);
		expect(result.amountOut).toBe(plancksToTokens(toUsdt.amountOut, 6));
		expect(result.minPlancksOut).toBe(getMinAmountOut(toUsdt.amountOut, 0.005));
		expect(
			result.pathQuote.quote?.hops.map((hop) => hop.protocolCommission),
		).toEqual([toDot.protocolCommission, toUsdt.protocolCommission]);
	});

	it("charges each pool of a two-hop swap its own fee", () => {
		fixture.lpFees[`${DOT}/${USDT}`] = 10_000;
		const result = renderPricing("10", getAmmRoute(USDC, USDT));

		const toDot = getAmmOutput(TEN_USDC, RESERVE_USDC, RESERVE_DOT, 3000);
		const toUsdt = getAmmOutput(
			toDot.amountOut,
			RESERVE_DOT_USDT,
			RESERVE_USDT,
			10_000,
		);

		expect(result.swapPlancksOut).toBe(toUsdt.amountOut);
		expect(
			result.pathQuote.quote?.hops.map((hop) => hop.protocolCommission),
		).toEqual([toDot.protocolCommission, toUsdt.protocolCommission]);
	});

	it("reports a missing second pool on a two-hop swap", () => {
		fixture.pools[`${DOT}/${USDT}`] = null;
		const result = renderPricing("10", getAmmRoute(USDC, USDT));

		expect(result.swapPlancksOut).toBeUndefined();
		expect(result.outputErrorMessage).toBe("Liquidity pool not found");
	});

	it("gives the recipient error precedence over liquidity errors", () => {
		fixture.pools[`${DOT}/${USDC}`] = [0n, 0n];
		fixture.recipientCanReceive = {
			canReceive: false,
			reason: "Recipient cannot receive this token",
		};
		const result = renderPricing();

		expect(result.outputErrorMessage).toBe(
			"Recipient cannot receive this token",
		);
	});

	it("rejects an unparseable amount", () => {
		const result = renderPricing("not-a-number");

		expect(result.isValidAmountIn).toBe(false);
		expect(result.totalIn).toBeNull();
		expect(result.swapPlancksOut).toBeUndefined();
	});
});
