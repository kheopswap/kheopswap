import { map } from "rxjs";
import type { TokenId } from "../registry/tokens/types";
import { getPoolReserves$ } from "../services/pools/reserves";
import { bindSerialized } from "../utils/bindSerialized";

type UsePoolReservesByTokenIdsProps = {
	tokenId1: TokenId | null | undefined;
	tokenId2: TokenId | null | undefined;
};

type UsePoolReservesByTokenIdsResult = {
	data: [bigint, bigint] | null | undefined;
	lpFee: number | null | undefined;
	isLoading: boolean;
};

const usePoolReserves = bindSerialized(
	(tokenId1: TokenId | null, tokenId2: TokenId | null) =>
		getPoolReserves$(tokenId1, tokenId2).pipe(
			map(
				({ reserves, lpFee, isLoading }): UsePoolReservesByTokenIdsResult => ({
					data: reserves,
					lpFee,
					isLoading,
				}),
			),
		),
	(): UsePoolReservesByTokenIdsResult => ({
		data: undefined,
		lpFee: undefined,
		isLoading: true,
	}),
);

export const usePoolReservesByTokenIds = ({
	tokenId1,
	tokenId2,
}: UsePoolReservesByTokenIdsProps): UsePoolReservesByTokenIdsResult =>
	usePoolReserves(tokenId1 ?? null, tokenId2 ?? null);
