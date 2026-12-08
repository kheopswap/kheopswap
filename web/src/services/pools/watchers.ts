import { isEqual } from "es-toolkit";
import { distinctUntilChanged, filter } from "rxjs";
import {
	POOLS_CACHE_DURATION,
	STORAGE_QUERY_TIMEOUT,
} from "../../common/constants";
import { type Api, getApi } from "../../papi/getApi";
import { getChainById } from "../../registry/chains/chains";
import type {
	ChainAssetHub,
	ChainIdAssetHub,
} from "../../registry/chains/types";
import type { TokenIdsPair } from "../../registry/tokens/types";
import type { XcmV5Multilocation } from "../../registry/types/xcm";
import { getTokenIdFromXcmV5Multilocation } from "../../registry/utils/xcmMultiLocation";
import { logger } from "../../utils/logger";
import { sleep } from "../../utils/sleep";
import { throwAfter } from "../../utils/throwAfter";
import { pollChainStatus } from "../pollChainStatus";
import { poolsStore$ } from "./store";
import { poolsByChainSubscriptions$ } from "./subscriptions";
import type { AssetConvertionPoolDef } from "./types";

export const {
	getLoadingStatus$,
	loadingStatusByChain$: chainPoolsStatuses$,
	setLoadingStatus,
} = pollChainStatus("poolsByChainStatuses", POOLS_CACHE_DURATION);

const WATCHERS = new Map<ChainIdAssetHub, () => void>();

type WithPoolFees<T> = Extract<T, { PoolFees: unknown }>;

const getPoolFeeEntries = async (
	api: Api<ChainIdAssetHub>,
	signal: AbortSignal,
) => {
	const { compat } = await api.getStaticApis({ at: "best", signal });
	const compatHelpers = compat.query.AssetConversion as WithPoolFees<
		typeof compat.query.AssetConversion
	>;
	if (!compatHelpers.PoolFees.isCompatible()) return [];

	const query = api.query.AssetConversion as WithPoolFees<
		typeof api.query.AssetConversion
	>;
	return query.PoolFees.getEntries({ at: "best", signal });
};

export const fetchAssetConvertionPools = async (
	chain: ChainAssetHub,
	signal: AbortSignal,
) => {
	const api = await getApi(chain.id);
	if (signal.aborted) return;

	await api.waitReady;
	if (signal.aborted) return;

	const stopWatch = logger.timer(`fetch pools & metadata - ${chain.id}`);
	const [rawPools, rawPoolAssets, rawPoolFees, defaultLpFee] =
		await Promise.all([
			api.query.AssetConversion.Pools.getEntries({ at: "best", signal }),
			api.query.PoolAssets.Asset.getEntries({ at: "best", signal }),
			getPoolFeeEntries(api, signal),
			api.constants.AssetConversion.LPFee(),
		]);
	stopWatch();

	const getTokenIds = (poolKey: XcmV5Multilocation[]) =>
		poolKey.map((location) =>
			getTokenIdFromXcmV5Multilocation(chain.id, location),
		) as TokenIdsPair;
	const lpFeeByPool = new Map(
		rawPoolFees.map(({ keyArgs: [poolKey], value }) => [
			getTokenIds(poolKey).join(),
			value,
		]),
	);

	const pools = rawPools
		.map<AssetConvertionPoolDef | null>((d) => {
			const poolAssetId = d.value;
			const poolAsset = rawPoolAssets.find((p) => p.keyArgs[0] === poolAssetId);

			if (!poolAsset) return null;

			const tokenIds = getTokenIds(d.keyArgs[0]);
			const pool: AssetConvertionPoolDef = {
				type: "asset-convertion",
				chainId: chain.id,
				poolAssetId,
				tokenIds,
				owner: poolAsset.value.owner,
				lpFee: lpFeeByPool.get(tokenIds.join()) ?? defaultLpFee,
			};

			return pool;
		})
		.filter((p): p is AssetConvertionPoolDef => !!p);

	const currentChainPools = poolsStore$.value[chain.id] ?? [];

	if (!isEqual(currentChainPools, pools))
		poolsStore$.next({
			...poolsStore$.value,
			[chain.id]: pools,
		});
};

const watchPoolsByChain = (chainId: ChainIdAssetHub) => {
	const watchController = new AbortController();
	let retryTimeout = 3_000;

	const refresh = async () => {
		if (watchController.signal.aborted) return;

		const refreshController = new AbortController();
		const cancelRefresh = () => refreshController.abort();
		watchController.signal.addEventListener("abort", cancelRefresh);

		try {
			setLoadingStatus(chainId, "loading");

			const chain = getChainById(chainId);
			if (!chain) throw new Error(`Could not find chain ${chainId}`);

			await Promise.race([
				Promise.all([
					fetchAssetConvertionPools(chain, refreshController.signal),
					// more pool types to fetch here
				]),
				throwAfter(STORAGE_QUERY_TIMEOUT, "Failed to fetch tokens (timeout)"),
			]);

			if (!watchController.signal.aborted) setLoadingStatus(chainId, "loaded");
		} catch (err) {
			refreshController.abort();
			console.error("Failed to fetch tokens", { chainId, err });
			// wait before retrying to prevent browser from hanging
			await sleep(retryTimeout);
			retryTimeout *= 2; // increase backoff duration
			setLoadingStatus(chainId, "stale");
		}

		watchController.signal.removeEventListener("abort", cancelRefresh);
	};

	const sub = getLoadingStatus$(chainId)
		.pipe(
			distinctUntilChanged(),
			filter((status) => status === "stale"),
		)
		.subscribe(() => {
			refresh();
		});

	return () => {
		sub.unsubscribe();
		watchController.abort();
	};
};

poolsByChainSubscriptions$.subscribe((chainIds) => {
	// remove watchers that are not needed anymore
	const existingIds = Array.from(WATCHERS.keys());
	const watchersToStop = existingIds.filter((id) => !chainIds.includes(id));

	for (const chainId of watchersToStop) {
		WATCHERS.get(chainId)?.();
		WATCHERS.delete(chainId);
	}
	setLoadingStatus(watchersToStop, "stale");

	// add missing watchers
	for (const chainId of chainIds.filter((id) => !WATCHERS.has(id)))
		WATCHERS.set(chainId, watchPoolsByChain(chainId));
});

export const getPoolsWatchersCount = () => WATCHERS.size;
