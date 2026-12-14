import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TokenNative } from "../registry/tokens/types";
import { TokenAmountPicker } from "./TokenAmountPicker";

vi.mock("./TokenSelectButton", () => ({ TokenSelectButton: () => null }));
vi.mock("./StablePrice", () => ({ StablePrice: () => null }));

afterEach(cleanup);

const dot: TokenNative = {
	id: "native::pah",
	type: "native",
	chainId: "pah",
	decimals: 10,
	symbol: "DOT",
	name: "Polkadot",
	verified: undefined,
	isSufficient: true,
};

const paste = (input: HTMLInputElement, text: string) => {
	input.focus();
	input.select();
	const event = new InputEvent("beforeinput", {
		inputType: "insertFromPaste",
		data: text,
		bubbles: true,
		cancelable: true,
	});
	if (input.dispatchEvent(event)) {
		input.value = text;
		input.dispatchEvent(new InputEvent("input", { bubbles: true }));
	}
};

describe("TokenAmountPicker", () => {
	it.each([
		["12.5 DOT", "12.5"],
		["0.5 KSM", "0.5"],
		["12.5", "12.5"],
	])("keeps the decimal point of a pasted %s", (pasted, expected) => {
		render(
			<TokenAmountPicker
				inputProps={{}}
				tokenId={dot.id}
				tokens={{ [dot.id]: dot }}
				plancks={null}
				isLoading={false}
				onTokenChange={() => {}}
			/>,
		);
		const input = screen.getByLabelText<HTMLInputElement>("Token amount");

		paste(input, pasted);

		expect(input.value).toBe(expected);
	});
});
