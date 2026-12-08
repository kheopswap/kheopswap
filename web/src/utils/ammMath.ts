/**
 * Pure constant-product AMM math functions.
 *
 * These implement the Substrate AssetConversion pallet formulas:
 * https://github.com/paritytech/substrate/blob/e076bdad1fefb5a0e2461acf7e2cab1192f3c9f3/frame/asset-conversion/src/lib.rs#L1108
 */

import type { Token, TokenAmount } from "../registry/tokens/types";

export const PERMILL = 1_000_000n;

/**
 * Compute the output amount for a constant-product AMM swap, applying the LP fee.
 *
 * @param amountIn  Input amount in plancks.
 * @param reserveIn  Reserve of the input asset.
 * @param reserveOut  Reserve of the output asset.
 * @param lpFee  The pool's swap fee as a Permill (3000 → 0.3%).
 * @returns `{ amountOut, protocolCommission }` — output plancks and the fee retained by the pool.
 */
export const getAmmOutput = (
	amountIn: bigint,
	reserveIn: bigint,
	reserveOut: bigint,
	lpFee: number,
): { amountOut: bigint; protocolCommission: bigint } => {
	if (reserveIn === 0n || reserveOut === 0n) throw new Error("No liquidity");

	const amountInWithFee = amountIn * (PERMILL - BigInt(lpFee));
	const protocolCommission = (PERMILL * amountIn - amountInWithFee) / PERMILL;
	const numerator = amountInWithFee * reserveOut;
	const denominator = reserveIn * PERMILL + amountInWithFee;
	const amountOut = numerator / denominator;

	return { amountOut, protocolCommission };
};

export const getAmmInput = (
	amountOut: bigint,
	reserveIn: bigint,
	reserveOut: bigint,
	lpFee: number,
): bigint | null => {
	if (amountOut >= reserveOut) return null;

	return (
		(reserveIn * amountOut * PERMILL) /
			((reserveOut - amountOut) * (PERMILL - BigInt(lpFee))) +
		1n
	);
};

/**
 * Compute the minimum acceptable output after applying the user's slippage tolerance.
 *
 * @param plancksOut  Expected output.
 * @param slippage  Slippage tolerance as a ratio (e.g. 0.005 → 0.5%).
 * @returns Minimum plancks out.
 */
export const getMinAmountOut = (
	plancksOut: bigint,
	slippage: number,
): bigint => {
	const safetyDecimal = 10000n;
	return (
		(plancksOut * (safetyDecimal - BigInt(slippage * Number(safetyDecimal)))) /
		safetyDecimal
	);
};

/**
 * Split the app commission from the total user input.
 *
 * @param totalIn  Total plancks the user entered.
 * @param appFeePercent  App fee as a percentage (e.g. 0.3 → 0.3%).
 * @returns `{ plancksIn, appFee }` — net input for the swap and the fee portion.
 */
export const splitAppCommission = (
	totalIn: bigint,
	appFeePercent: number,
): { plancksIn: bigint; appFee: bigint } => {
	const feeNum = totalIn * BigInt(Number(appFeePercent * 10000).toFixed());
	const appFee = feeNum / 1000000n;
	const plancksIn = totalIn - appFee;
	return { plancksIn, appFee };
};

export const getMaxSwapAmount = ({
	balance,
	tokenIn,
	existentialDeposit,
	fee,
	deliveryFee,
}: {
	balance: bigint;
	tokenIn: Pick<Token, "id" | "type">;
	existentialDeposit: bigint;
	fee: TokenAmount;
	deliveryFee: TokenAmount | undefined;
}): bigint => {
	const paysFee = fee.tokenId === tokenIn.id;
	const reserved =
		(paysFee ? 2n * fee.plancks : 0n) +
		(paysFee || tokenIn.type === "native" ? existentialDeposit : 0n) +
		(deliveryFee?.tokenId === tokenIn.id ? deliveryFee.plancks : 0n);
	return reserved <= balance ? balance - reserved : balance;
};
