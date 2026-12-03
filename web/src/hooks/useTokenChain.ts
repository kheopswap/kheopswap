import { useMemo } from "react";
import type { Chain } from "../registry/chains/types";
import { parseTokenId } from "../registry/tokens/helpers";
import type { TokenId } from "../registry/tokens/types";
import { useRelayChains } from "../state/relay";

export const useTokenChain = ({
	tokenId,
}: {
	tokenId: TokenId | null | undefined;
}): Chain | undefined => {
	const { allChains, bridgedAssetHub } = useRelayChains();

	return useMemo(() => {
		if (!tokenId) return undefined;
		const { chainId } = parseTokenId(tokenId);
		return [...allChains, bridgedAssetHub].find(
			(chain) => chain?.id === chainId,
		);
	}, [allChains, bridgedAssetHub, tokenId]);
};
