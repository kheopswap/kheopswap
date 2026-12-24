// AssetsTrapFailed means the chain burned an amount too small for its trap account to hold, and still recorded it as trapped
export const isAssetsTrapped = ({
	type,
	value,
}: {
	type: string;
	value: { type: string };
}) =>
	type === "PolkadotXcm" &&
	(value.type === "AssetsTrapped" || value.type === "AssetsTrapFailed");
