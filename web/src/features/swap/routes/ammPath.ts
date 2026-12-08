import type { TokenId } from "../../../registry/tokens/types";
import { getAmmOutput, getMinAmountOut, PERMILL } from "../../../utils/ammMath";

export type HopPath<T> = readonly [T] | readonly [T, T];

export type AmmHop = { tokenIdIn: TokenId; tokenIdOut: TokenId };

// Asset Hub pools pair every token with native, so a path has one hop when
// either side is native, else two through native.
export type AmmPath = HopPath<AmmHop>;

export type PoolHop = AmmHop & {
	reserveIn: bigint;
	reserveOut: bigint;
	lpFee: number;
};

export type PoolSwap = { amountIn: bigint; amountOut: bigint };

export type QuotedHop = AmmHop & {
	amountIn: bigint;
	amountOut: bigint;
	minOut: bigint;
	protocolCommission: bigint;
};

export type AmmPathQuote = {
	hops: HopPath<QuotedHop>;
	amountOut: bigint;
	minOut: bigint;
	priceImpact: number;
};

export const getLastHop = <T>(path: HopPath<T>): T =>
	path.length === 1 ? path[0] : path[1];

export const mapHopPath = <T, U>(
	path: HopPath<T>,
	map: (hop: T, index: 0 | 1) => U,
): HopPath<U> =>
	path.length === 1 ? [map(path[0], 0)] : [map(path[0], 0), map(path[1], 1)];

export const afterFirstPoolSwap = (
	hops: HopPath<PoolHop>,
	{ amountIn, amountOut }: PoolSwap,
): HopPath<PoolHop> =>
	mapHopPath(hops, (hop, index) =>
		index === 0
			? {
					...hop,
					reserveIn: hop.reserveIn + amountIn,
					reserveOut: hop.reserveOut - amountOut,
				}
			: hop,
	);

export const getPathTokenIds = (path: AmmPath): TokenId[] => [
	path[0].tokenIdIn,
	...path.map(({ tokenIdOut }) => tokenIdOut),
];

export const getAmmPath = (
	tokenIdIn: TokenId,
	tokenIdOut: TokenId,
	nativeTokenId: TokenId,
): AmmPath =>
	tokenIdIn === nativeTokenId || tokenIdOut === nativeTokenId
		? [{ tokenIdIn, tokenIdOut }]
		: [
				{ tokenIdIn, tokenIdOut: nativeTokenId },
				{ tokenIdIn: nativeTokenId, tokenIdOut },
			];

export const quoteAmmPath = ({
	hops,
	plancksIn,
	slippage,
}: {
	hops: HopPath<PoolHop>;
	plancksIn: bigint;
	slippage: number;
}): AmmPathQuote => {
	const quoteHop = (
		{ tokenIdIn, tokenIdOut, reserveIn, reserveOut, lpFee }: PoolHop,
		amountIn: bigint,
	): QuotedHop => {
		const { amountOut, protocolCommission } = getAmmOutput(
			amountIn,
			reserveIn,
			reserveOut,
			lpFee,
		);
		return {
			tokenIdIn,
			tokenIdOut,
			amountIn,
			amountOut,
			minOut: getMinAmountOut(amountOut, slippage),
			protocolCommission,
		};
	};

	const first = quoteHop(hops[0], plancksIn);
	const quoted: HopPath<QuotedHop> =
		hops.length === 1 ? [first] : [first, quoteHop(hops[1], first.amountOut)];
	const { amountOut, minOut } = getLastHop(quoted);

	return {
		hops: quoted,
		amountOut,
		minOut,
		priceImpact: getPriceImpact(hops, plancksIn),
	};
};

const PRICE_IMPACT_PRECISION = 1_000_000_000n;

const getPriceImpact = (hops: HopPath<PoolHop>, plancksIn: bigint): number => {
	const [spot, execution] = hops.reduce(
		([spot, execution, amountIn], { reserveIn, reserveOut, lpFee }) => [
			spot * reserveIn * PERMILL,
			execution * (reserveIn * PERMILL + amountIn * (PERMILL - BigInt(lpFee))),
			getAmmOutput(amountIn, reserveIn, reserveOut, lpFee).amountOut,
		],
		[1n, 1n, plancksIn],
	);
	const ratio = (spot * PRICE_IMPACT_PRECISION) / execution;
	return (
		Number(ratio - PRICE_IMPACT_PRECISION) / Number(PRICE_IMPACT_PRECISION)
	);
};

type HopReserves = {
	data: readonly [bigint, bigint] | null | undefined;
	lpFee: number | null | undefined;
	isLoading: boolean;
};

export type PathLiquidity =
	| { status: "loading" }
	| { status: "no-pool" }
	| { status: "no-liquidity" }
	| { status: "available"; hops: HopPath<PoolHop> };

const toPoolHop = (
	hop: AmmHop,
	{ data, lpFee }: HopReserves,
): PoolHop | null =>
	data?.[0] && data[1] && typeof lpFee === "number"
		? { ...hop, reserveIn: data[0], reserveOut: data[1], lpFee }
		: null;

export const getPathLiquidity = (
	path: AmmPath,
	firstReserves: HopReserves,
	secondReserves: HopReserves,
): PathLiquidity => {
	const reserves =
		path.length === 1 ? [firstReserves] : [firstReserves, secondReserves];
	if (reserves.some(({ isLoading }) => isLoading)) return { status: "loading" };
	if (reserves.some(({ data }) => !data)) return { status: "no-pool" };

	const first = toPoolHop(path[0], firstReserves);
	const second = path[1] && toPoolHop(path[1], secondReserves);
	if (!first || second === null) return { status: "no-liquidity" };

	return { status: "available", hops: second ? [first, second] : [first] };
};
