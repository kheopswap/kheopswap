import { useMemo } from "react";
import { usePoolReservesByTokenIds } from "../../../hooks/usePoolReservesByTokenIds";
import {
	type AmmPath,
	type AmmPathQuote,
	afterFirstPoolSwap,
	getPathLiquidity,
	type PathLiquidity,
	type PoolSwap,
	quoteAmmPath,
} from "./ammPath";

const LIQUIDITY_ERRORS: Partial<Record<PathLiquidity["status"], string>> = {
	"no-pool": "Liquidity pool not found",
	"no-liquidity": "Insufficient liquidity",
};

export type AmmPathQuoteState = {
	liquidity: PathLiquidity | null;
	quote: AmmPathQuote | undefined;
	isLoading: boolean;
	errorMessage: string | null;
};

export const useAmmPathQuote = ({
	path,
	plancksIn,
	slippage,
	firstPoolSwap = null,
}: {
	path: AmmPath | null;
	plancksIn: bigint | null | undefined;
	slippage: number;
	firstPoolSwap?: PoolSwap | null;
}): AmmPathQuoteState => {
	const firstReserves = usePoolReservesByTokenIds({
		tokenId1: path?.[0].tokenIdIn,
		tokenId2: path?.[0].tokenIdOut,
	});
	const secondReserves = usePoolReservesByTokenIds({
		tokenId1: path?.[1]?.tokenIdIn,
		tokenId2: path?.[1]?.tokenIdOut,
	});
	const liquidity = useMemo(
		() => path && getPathLiquidity(path, firstReserves, secondReserves),
		[path, firstReserves, secondReserves],
	);

	const quote = useMemo(
		() =>
			liquidity?.status === "available" && plancksIn
				? quoteAmmPath({
						hops: firstPoolSwap
							? afterFirstPoolSwap(liquidity.hops, firstPoolSwap)
							: liquidity.hops,
						plancksIn,
						slippage,
					})
				: undefined,
		[liquidity, plancksIn, slippage, firstPoolSwap],
	);

	return {
		liquidity,
		quote,
		isLoading: liquidity?.status === "loading",
		errorMessage: (liquidity && LIQUIDITY_ERRORS[liquidity.status]) ?? null,
	};
};
