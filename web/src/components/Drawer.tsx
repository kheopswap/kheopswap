import { Dialog } from "@base-ui/react/dialog";
import { type FC, type ReactNode, useCallback } from "react";
import { cn } from "../utils/cn";

type DrawerAnchor = "top" | "right" | "bottom" | "left";

type DrawerProps = {
	anchor: DrawerAnchor;
	children: ReactNode;
	isOpen?: boolean;
	className?: string;
	"aria-label"?: string;
	onDismiss?: () => void;
};

const anchorPositionClass: Record<DrawerAnchor, string> = {
	right: "right-0 top-0 h-dvh",
	left: "left-0 top-0 h-dvh",
	top: "left-0 top-0 w-screen",
	bottom: "left-0 bottom-0 w-screen",
};

const anchorAnimationClass: Record<DrawerAnchor, string> = {
	right:
		"data-open:translate-x-0 data-starting-style:translate-x-full data-ending-style:translate-x-full",
	left: "data-open:translate-x-0 data-starting-style:-translate-x-full data-ending-style:-translate-x-full",
	top: "data-open:translate-y-0 data-starting-style:-translate-y-full data-ending-style:-translate-y-full",
	bottom:
		"data-open:translate-y-0 data-starting-style:translate-y-full data-ending-style:translate-y-full",
};

export const Drawer: FC<DrawerProps> = ({
	anchor,
	children,
	isOpen,
	className,
	"aria-label": ariaLabel,
	onDismiss,
}) => {
	const handleOpenChange = useCallback(
		(open: boolean, details: Dialog.Root.ChangeEventDetails) => {
			if (
				details.reason === "escape-key" &&
				details.event.target instanceof Element &&
				details.event.target.closest("dialog:modal")
			) {
				details.cancel();
				return;
			}
			if (!open) onDismiss?.();
		},
		[onDismiss],
	);

	return (
		<Dialog.Root open={!!isOpen} onOpenChange={handleOpenChange}>
			<Dialog.Portal>
				<Dialog.Backdrop
					className={cn(
						"fixed inset-0 z-30 bg-scrim",
						"transition-opacity duration-300 ease-linear",
						"data-open:opacity-100",
						"data-starting-style:opacity-0",
						"data-ending-style:opacity-0",
						!onDismiss && "cursor-not-allowed",
					)}
				/>
				<Dialog.Popup
					aria-label={ariaLabel}
					className={cn(
						"fixed z-40 outline-hidden",
						"transition-transform duration-300 ease-in-out",
						anchorPositionClass[anchor],
						anchorAnimationClass[anchor],
						className,
					)}
				>
					{children}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};
