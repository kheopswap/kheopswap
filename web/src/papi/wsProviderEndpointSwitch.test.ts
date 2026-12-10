import type { JsonRpcProvider } from "polkadot-api";
import { getWsProvider } from "polkadot-api/ws";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

type JsonRpcMessage = Parameters<Parameters<JsonRpcProvider>[0]>[0];

const STOPPING_NODE = "wss://stopping";
const HEALTHY_NODE = "wss://healthy";

class FakeNode extends EventTarget {
	readonly url: string;
	private subscriptionCount = 0;

	constructor(url: string) {
		super();
		this.url = url;
		setTimeout(() => this.dispatchEvent(new Event("open")));
	}

	send(raw: string) {
		const { id, method } = JSON.parse(raw);
		if (method === "rpc_methods")
			return this.reply({
				id,
				result: { methods: ["chainHead_v1_follow", "chainHead_v1_unfollow"] },
			});
		if (method !== "chainHead_v1_follow") return;

		const subscription = `${this.url}-${this.subscriptionCount++}`;
		this.reply({ id, result: subscription });
		this.reply({
			method: "chainHead_v1_followEvent",
			params: {
				subscription,
				result:
					this.url === STOPPING_NODE
						? { event: "stop" }
						: { event: "initialized", finalizedBlockHashes: ["0x00"] },
			},
		});
	}

	close() {
		setTimeout(() => this.dispatchEvent(new Event("close")));
	}

	private reply(message: object) {
		setTimeout(() =>
			this.dispatchEvent(
				new MessageEvent("message", {
					data: JSON.stringify({ jsonrpc: "2.0", ...message }),
				}),
			),
		);
	}
}

beforeEach(() => {
	vi.stubGlobal("WebSocket", FakeNode);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

it("answers the follow under the id it was sent with after leaving a node that keeps stopping it", async () => {
	const received: JsonRpcMessage[] = [];
	const sentIds: string[] = [];
	const follow = () => {
		const id = `follow-${sentIds.length}`;
		sentIds.push(id);
		connection.send({
			jsonrpc: "2.0",
			id,
			method: "chainHead_v1_follow",
			params: [true],
		});
	};
	const connection = getWsProvider([STOPPING_NODE, HEALTHY_NODE])((message) => {
		received.push(message);
		if ("params" in message && message.params.result?.event === "stop")
			follow();
	});
	follow();

	const healthySubscription = () =>
		received.find(
			(message) =>
				"result" in message &&
				typeof message.result === "string" &&
				message.result.startsWith(HEALTHY_NODE),
		);
	await vi.waitFor(() => expect(healthySubscription()).toBeDefined(), {
		timeout: 5000,
	});

	expect(sentIds).toContain(healthySubscription()?.id);
	connection.disconnect();
});
