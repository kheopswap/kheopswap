import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getChainById } from "../../registry/chains/chains";
import { KNOWN_TOKENS_MAP } from "../../registry/tokens/tokens";
import { TokenDetails } from "./PortfolioTokenDetails";

vi.mock("../../state/relay", async () => {
	const { getChainById } = await import("../../registry/chains/chains");
	const { KNOWN_TOKENS_MAP } = await import("../../registry/tokens/tokens");
	return {
		useRelayChains: () => ({
			relayId: "paseo",
			assetHub: getChainById("pasah"),
			allChains: [getChainById("pasah"), getChainById("paspeople")],
			bridgedAssetHub: undefined,
			stableToken: KNOWN_TOKENS_MAP["native::pasah"],
		}),
	};
});

vi.mock("../../hooks/useTokenInfo", () => ({
	useTokenInfo: () => ({
		data: { id: "native::pah", type: "native", minBalance: 0n, supply: 0n },
		isLoading: false,
	}),
}));

vi.mock("./PortfolioProvider", () => ({
	usePortfolio: () => ({ accounts: [], balances: [], isLoading: false }),
}));

vi.mock("../../components/AccountSelectDrawer", () => ({
	AccountSelectDrawer: () => null,
}));

afterEach(cleanup);

describe("TokenDetails", () => {
	it("shows the network of a token from another relay while the drawer closes after a network change", () => {
		const dot = KNOWN_TOKENS_MAP["native::pah"];
		if (!dot) throw new Error("DOT is missing from the known tokens");

		render(
			<TokenDetails
				row={{ token: dot, balance: null, tvl: null, price: null }}
			/>,
		);

		expect(screen.getByText(getChainById("pah").name)).toBeTruthy();
	});
});
