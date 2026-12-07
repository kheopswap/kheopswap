import { XcmV5Junction, XcmV5Junctions } from "@polkadot-api/descriptors";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ChainAssetHub } from "../../registry/chains/types";
import { poolsStore$ } from "./store";
import { fetchAssetConvertionPools } from "./watchers";

const NATIVE = { parents: 1, interior: XcmV5Junctions.Here() };
const getAssetLocation = (assetId: number) => ({
	parents: 0,
	interior: XcmV5Junctions.X2([
		XcmV5Junction.PalletInstance(50),
		XcmV5Junction.GeneralIndex(BigInt(assetId)),
	]),
});
const USDT_POOL_KEY = [NATIVE, getAssetLocation(1984)];
const USDC_POOL_KEY = [NATIVE, getAssetLocation(1337)];

const fixture = vi.hoisted(() => ({ runtimeHasPoolFees: true }));

const api = {
	waitReady: Promise.resolve(),
	query: {
		AssetConversion: {
			Pools: {
				getEntries: async () => [
					{ keyArgs: [USDT_POOL_KEY], value: 1 },
					{ keyArgs: [USDC_POOL_KEY], value: 2 },
				],
			},
			PoolFees: {
				getEntries: async () => [{ keyArgs: [USDT_POOL_KEY], value: 10_000 }],
			},
		},
		PoolAssets: {
			Asset: {
				getEntries: async () => [
					{ keyArgs: [1], value: { owner: "5UsdtPoolOwner" } },
					{ keyArgs: [2], value: { owner: "5UsdcPoolOwner" } },
				],
			},
		},
	},
	constants: { AssetConversion: { LPFee: async () => 3_000 } },
	getStaticApis: async () => ({
		compat: {
			query: {
				AssetConversion: {
					PoolFees: { isCompatible: () => fixture.runtimeHasPoolFees },
				},
			},
		},
	}),
};

vi.mock("../../papi/getApi", () => ({ getApi: async () => api }));

const CHAIN = { id: "pah" } as ChainAssetHub;

const fetchPoolFees = async () => {
	await fetchAssetConvertionPools(CHAIN, new AbortController().signal);
	return Object.fromEntries(
		(poolsStore$.value.pah ?? []).map((pool) => [pool.tokenIds[1], pool.lpFee]),
	);
};

beforeEach(() => {
	fixture.runtimeHasPoolFees = true;
	poolsStore$.next({ ...poolsStore$.value, pah: [] });
});

describe("fetchAssetConvertionPools", () => {
	it("gives a pool its PoolFees entry and the others the chain LPFee", async () => {
		expect(await fetchPoolFees()).toEqual({
			"asset::pah::1984": 10_000,
			"asset::pah::1337": 3_000,
		});
	});

	it("gives every pool the chain LPFee when the runtime has no PoolFees", async () => {
		fixture.runtimeHasPoolFees = false;

		expect(await fetchPoolFees()).toEqual({
			"asset::pah::1984": 3_000,
			"asset::pah::1337": 3_000,
		});
	});
});
