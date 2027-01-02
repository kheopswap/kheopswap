import type { FC, PropsWithChildren } from "react";
import { Styles } from "../../components/styles";
import { useTransaction } from "./TransactionProvider";

type TransactionSubmitButtonProps = PropsWithChildren<{
	disabled?: boolean;
}>;

export const TransactionSubmitButton: FC<TransactionSubmitButtonProps> = ({
	children,
	disabled,
}) => {
	const {
		canSubmit,
		isEthereumNetworkMismatch,
		isSwitchingEthereumNetwork,
		onSwitchEthereumNetwork,
	} = useTransaction();

	// Without distinct keys, React reuses the DOM node. When the switch completes during the click, the browser would
	// then submit the form with that same click.
	if (isEthereumNetworkMismatch) {
		return (
			<button
				key="switch-network"
				type="button"
				className={Styles.primaryButton}
				disabled={isSwitchingEthereumNetwork}
				onClick={onSwitchEthereumNetwork}
			>
				Switch network
			</button>
		);
	}

	return (
		<button
			key="submit"
			type="submit"
			className={Styles.primaryButton}
			disabled={disabled || !canSubmit}
		>
			{children}
		</button>
	);
};
