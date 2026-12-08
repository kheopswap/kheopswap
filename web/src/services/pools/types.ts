import type { SS58String } from "polkadot-api";
import type { ChainIdAssetHub } from "../../registry/chains/types";
import type { TokenIdsPair } from "../../registry/tokens/types";

export type AssetConvertionPoolDef = {
	type: "asset-convertion";
	chainId: ChainIdAssetHub;
	poolAssetId: number;
	tokenIds: TokenIdsPair;
	owner: SS58String;
	lpFee: number;
};

export type AssetConvertionPoolDefStorage = {
	type: "asset-convertion";
	chainId: ChainIdAssetHub;
	poolAssetId: number;
	tokenIds: TokenIdsPair;
	owner: SS58String;
	lpFee: number;
};

export type Pool = AssetConvertionPoolDef; // add other pool types later

export type PoolStorage = AssetConvertionPoolDefStorage; // add other pool types later
