import { describe, expect, it } from "vitest";
import {
	type AmmPath,
	getAmmPath,
	getPathLiquidity,
	getPathTokenIds,
	mapHopPath,
	quoteAmmPath,
} from "./ammPath";
import type { OriginDryRun } from "./xcm/xcmQuote";
import { dotToUsdt, usdcToUsdt } from "./xcmSwap/xcmSwap.fixtures";

const DOT = "native::pah";
const USDT = "asset::pah::1984";
const USDC = "asset::pah::1337";

const getSwapAmountsOut = (origin: OriginDryRun) =>
	origin.success
		? origin.value.emitted_events.flatMap((event) =>
				event.type === "AssetConversion" &&
				event.value.type === "SwapCreditExecuted"
					? [event.value.value.amount_out]
					: [],
			)
		: [];

describe("getAmmPath", () => {
	it.each([
		["from native", DOT, USDT],
		["to native", USDT, DOT],
	])("swaps %s in one hop", (_, tokenIdIn, tokenIdOut) => {
		expect(getAmmPath(tokenIdIn, tokenIdOut, DOT)).toEqual([
			{ tokenIdIn, tokenIdOut },
		]);
	});

	it("swaps two assets through native", () => {
		expect(getAmmPath(USDC, USDT, DOT)).toEqual([
			{ tokenIdIn: USDC, tokenIdOut: DOT },
			{ tokenIdIn: DOT, tokenIdOut: USDT },
		]);
	});
});

describe("getPathTokenIds", () => {
	it.each([
		["one hop", getAmmPath(DOT, USDT, DOT), [DOT, USDT]],
		["two hops through native", getAmmPath(USDC, USDT, DOT), [USDC, DOT, USDT]],
	])("lists every token of %s in order", (_, path, tokenIds) => {
		expect(getPathTokenIds(path)).toEqual(tokenIds);
	});
});

describe("quoteAmmPath", () => {
	it.each([
		["USDC to USDT through DOT", usdcToUsdt, getAmmPath(USDC, USDT, DOT)],
		["DOT to USDT", dotToUsdt, getAmmPath(DOT, USDT, DOT)],
	] as const)(
		"matches what Asset Hub swapped and the probe's minimums for %s",
		(_, fixture, path: AmmPath) => {
			const quote = quoteAmmPath({
				hops: mapHopPath(path, (hop, index) => {
					const reserves = fixture.reserves[index];
					if (!reserves) throw new Error("fixture lacks reserves for a hop");
					return {
						...hop,
						reserveIn: reserves[0],
						reserveOut: reserves[1],
						lpFee: fixture.lpFee,
					};
				}),
				plancksIn: fixture.swapAmount,
				slippage: Number(fixture.slippageBps) / 10_000,
			});

			expect(quote.hops.map(({ amountOut }) => amountOut)).toEqual(
				getSwapAmountsOut(fixture.origin),
			);
			expect(quote.hops.map(({ minOut }) => minOut)).toEqual(fixture.mins);
			expect(quote.hops[0].amountIn).toBe(fixture.swapAmount);
			expect(quote.amountOut).toBe(quote.hops.at(-1)?.amountOut);
			expect(quote.minOut).toBe(fixture.mins.at(-1));
		},
	);
});

describe("quoteAmmPath price impact", () => {
	const RESERVE = 1_000_000_000_000n;
	const quote = (path: AmmPath, plancksIn: bigint, lpFee = 3000) =>
		quoteAmmPath({
			hops: mapHopPath(path, (hop) => ({
				...hop,
				reserveIn: RESERVE,
				reserveOut: RESERVE,
				lpFee,
			})),
			plancksIn,
			slippage: 0,
		});

	it.each([
		["one pool", getAmmPath(DOT, USDT, DOT)],
		["two pools", getAmmPath(USDC, USDT, DOT)],
	])(
		"is near zero for a small trade through %s, pool fees aside",
		(_, path) => {
			expect(quote(path, RESERVE / 1_000_000n).priceImpact).toBeCloseTo(0, 5);
		},
	);

	it("measures how far the trade moves along the curve", () => {
		expect(quote(getAmmPath(DOT, USDT, DOT), RESERVE, 0).priceImpact).toBe(
			-0.5,
		);
	});

	it("ignores the output rounding down to a whole planck", () => {
		const tenThousandDot = 100_000_000_000_000n;
		const fiveHundredZeroDecimalTokens = 500n;
		const thirtyDot = 300_000_000_000n;
		const { amountOut, priceImpact } = quoteAmmPath({
			hops: [
				{
					tokenIdIn: DOT,
					tokenIdOut: USDT,
					reserveIn: tenThousandDot,
					reserveOut: fiveHundredZeroDecimalTokens,
					lpFee: 3000,
				},
			],
			plancksIn: thirtyDot,
			slippage: 0,
		});

		expect(amountOut).toBe(1n);
		expect(priceImpact).toBeCloseTo(-0.00298, 5);
	});

	it("is near zero for a dust trade whose output rounds to nothing", () => {
		const { amountOut, priceImpact } = quote(getAmmPath(DOT, USDT, DOT), 1n);

		expect(amountOut).toBe(0n);
		expect(priceImpact).toBeCloseTo(0, 5);
	});

	it("keeps an impact just under 0.01% above the display floor", () => {
		expect(
			quote(getAmmPath(DOT, USDT, DOT), 100_000_000n).priceImpact,
		).toBeGreaterThan(-0.0001);
	});

	it("leaves out the fee of each pool when two pools charge different fees", () => {
		const { priceImpact } = quoteAmmPath({
			hops: [
				{
					tokenIdIn: USDC,
					tokenIdOut: DOT,
					reserveIn: RESERVE,
					reserveOut: RESERVE,
					lpFee: 3000,
				},
				{
					tokenIdIn: DOT,
					tokenIdOut: USDT,
					reserveIn: RESERVE,
					reserveOut: RESERVE,
					lpFee: 20_000,
				},
			],
			plancksIn: RESERVE / 1_000_000n,
			slippage: 0,
		});

		expect(priceImpact).toBeCloseTo(0, 5);
	});
});

describe("quoteAmmPath pool fees", () => {
	it("charges each hop the fee of its own pool", () => {
		const reserve = 1_000_000_000_000n;
		const plancksIn = 1_000_000_000n;
		const { hops } = quoteAmmPath({
			hops: [
				{
					tokenIdIn: USDC,
					tokenIdOut: DOT,
					reserveIn: reserve,
					reserveOut: reserve,
					lpFee: 3000,
				},
				{
					tokenIdIn: DOT,
					tokenIdOut: USDT,
					reserveIn: reserve,
					reserveOut: reserve,
					lpFee: 10_000,
				},
			],
			plancksIn,
			slippage: 0,
		});

		expect(hops.map(({ protocolCommission }) => protocolCommission)).toEqual([
			(plancksIn * 3n) / 1000n,
			(hops[0].amountOut * 1n) / 100n,
		]);
	});
});

describe("getPathLiquidity", () => {
	const loaded = (data: readonly [bigint, bigint] | null, lpFee = 3000) => ({
		data,
		lpFee: data && lpFee,
		isLoading: false,
	});
	const NO_SECOND_HOP = loaded(null);

	it("ignores the absent second pool of a one-hop path", () => {
		expect(
			getPathLiquidity(
				getAmmPath(DOT, USDT, DOT),
				loaded([5n, 7n]),
				NO_SECOND_HOP,
			),
		).toEqual({
			status: "available",
			hops: [
				{
					tokenIdIn: DOT,
					tokenIdOut: USDT,
					reserveIn: 5n,
					reserveOut: 7n,
					lpFee: 3000,
				},
			],
		});
	});

	it("orients each pool along its hop", () => {
		expect(
			getPathLiquidity(
				getAmmPath(USDC, USDT, DOT),
				loaded([1n, 2n]),
				loaded([3n, 4n], 10_000),
			),
		).toMatchObject({
			status: "available",
			hops: [
				{ tokenIdIn: USDC, reserveIn: 1n, reserveOut: 2n, lpFee: 3000 },
				{ tokenIdOut: USDT, reserveIn: 3n, reserveOut: 4n, lpFee: 10_000 },
			],
		});
	});

	it.each([
		["a missing second pool", loaded(null), "no-pool"],
		["an empty second pool", loaded([0n, 0n]), "no-liquidity"],
	] as const)("refuses a two-hop path with %s", (_, secondReserves, status) => {
		expect(
			getPathLiquidity(
				getAmmPath(USDC, USDT, DOT),
				loaded([1n, 2n]),
				secondReserves,
			),
		).toEqual({ status });
	});

	it("waits for every pool of the path", () => {
		expect(
			getPathLiquidity(getAmmPath(USDC, USDT, DOT), loaded([1n, 2n]), {
				data: undefined,
				lpFee: undefined,
				isLoading: true,
			}),
		).toEqual({ status: "loading" });
	});
});
