import { act, cleanup, render, screen } from "@testing-library/react";
import { type FormEvent, useState } from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TransactionSubmitButton } from "./TransactionSubmitButton";

const wallet = vi.hoisted(() => ({
	onSwitchRequest: (_completeSwitch: () => void) => {},
}));

vi.mock("./TransactionProvider", () => ({
	useTransaction: () => {
		const [isEthereumNetworkMismatch, setIsMismatch] = useState(true);
		return {
			canSubmit: !isEthereumNetworkMismatch,
			isEthereumNetworkMismatch,
			isSwitchingEthereumNetwork: false,
			onSwitchEthereumNetwork: () =>
				wallet.onSwitchRequest(() => flushSync(() => setIsMismatch(false))),
		};
	},
}));

const onSubmit = vi.fn((e: FormEvent) => e.preventDefault());

const renderForm = () =>
	render(
		<form onSubmit={onSubmit}>
			<TransactionSubmitButton>Transfer</TransactionSubmitButton>
		</form>,
	);

// Native clicks: fireEvent's act() would delay the re-render until after the click's default action.
const clickButton = (name: string) =>
	screen.getByRole("button", { name }).click();

beforeEach(() => {
	onSubmit.mockClear();
});
afterEach(cleanup);

describe("TransactionSubmitButton", () => {
	it("does not submit when the network switch completes during the click", () => {
		wallet.onSwitchRequest = (completeSwitch) => completeSwitch();
		renderForm();

		clickButton("Switch network");
		expect(screen.getByRole("button", { name: "Transfer" })).toBeEnabled();
		expect(onSubmit).not.toHaveBeenCalled();

		clickButton("Transfer");
		expect(onSubmit).toHaveBeenCalledOnce();
	});

	it("does not submit when the network switch completes after the click", () => {
		let completeSwitch = () => {};
		wallet.onSwitchRequest = (complete) => {
			completeSwitch = complete;
		};
		renderForm();

		clickButton("Switch network");
		act(() => completeSwitch());
		expect(onSubmit).not.toHaveBeenCalled();

		clickButton("Transfer");
		expect(onSubmit).toHaveBeenCalledOnce();
	});
});
