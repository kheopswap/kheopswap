import {
	XcmV5Junction,
	XcmV5Junctions,
	XcmV5NetworkId,
} from "@polkadot-api/descriptors";
import { getTokenId } from "../../../../registry/tokens/helpers";
import type { XcmHopInbound } from "../../../../utils/xcmHop";
import type { XcmTransferArgs } from "../xcmTransfer/getXcmTransferCall";
import type { DeliveryFees, DestinationDryRun, OriginDryRun } from "./xcmQuote";

export type BridgeTransferFixture = (
	| { origin: "pah"; destination: "kah" }
	| { origin: "kah"; destination: "pah" }
) & {
	sender: string;
	beneficiary: string;
	amount: bigint;
	args: XcmTransferArgs;
	originDryRun: OriginDryRun;
	deliveryFees: DeliveryFees | null;
	inbound: XcmHopInbound | null;
	destinationDryRun: DestinationDryRun | null;
};

const getBridgedRelayTokenId = (
	chainId: "pah" | "kah",
	network: XcmV5NetworkId,
) =>
	getTokenId({
		type: "foreign-asset",
		chainId,
		location: {
			parents: 2,
			interior: XcmV5Junctions.X1(XcmV5Junction.GlobalConsensus(network)),
		},
	});

export const KSM_ON_PAH = getBridgedRelayTokenId(
	"pah",
	XcmV5NetworkId.Kusama(),
);
export const DOT_ON_KAH = getBridgedRelayTokenId(
	"kah",
	XcmV5NetworkId.Polkadot(),
);

export const ksmKusamaToPolkadot: BridgeTransferFixture = {
	origin: "kah",
	destination: "pah",
	sender: "F3opxRbN5ZbjJNU511Kj2TLuzFcDq9BGduA9TgiECafpg29",
	beneficiary: "F3opxRbN5ZbjJNU511Kj2TLuzFcDq9BGduA9TgiECafpg29",
	amount: 100000000000n,
	args: {
		dest: {
			type: "V5",
			value: {
				parents: 2,
				interior: {
					type: "X2",
					value: [
						{
							type: "GlobalConsensus",
							value: {
								type: "Polkadot",
								value: undefined,
							},
						},
						{
							type: "Parachain",
							value: 1000,
						},
					],
				},
			},
		},
		assets: {
			type: "V5",
			value: [
				{
					id: {
						parents: 1,
						interior: {
							type: "Here",
							value: undefined,
						},
					},
					fun: {
						type: "Fungible",
						value: 100000000000n,
					},
				},
			],
		},
		assets_transfer_type: {
			type: "LocalReserve",
			value: undefined,
		},
		remote_fees_id: {
			type: "V5",
			value: {
				parents: 1,
				interior: {
					type: "Here",
					value: undefined,
				},
			},
		},
		fees_transfer_type: {
			type: "LocalReserve",
			value: undefined,
		},
		custom_xcm_on_dest: {
			type: "V5",
			value: [
				{
					type: "DepositAsset",
					value: {
						assets: {
							type: "Wild",
							value: {
								type: "AllCounted",
								value: 1,
							},
						},
						beneficiary: {
							parents: 0,
							interior: {
								type: "X1",
								value: {
									type: "AccountId32",
									value: {
										network: undefined,
										id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
									},
								},
							},
						},
					},
				},
			],
		},
		weight_limit: {
			type: "Unlimited",
			value: undefined,
		},
	},
	originDryRun: {
		success: true,
		value: {
			execution_result: {
				success: true,
				value: {
					actual_weight: undefined,
					pays_fee: {
						type: "Yes",
						value: undefined,
					},
				},
			},
			emitted_events: [
				{
					type: "PolkadotXcm",
					value: {
						type: "Attempted",
						value: {
							outcome: {
								type: "Complete",
								value: {
									used: {
										ref_time: 290596000n,
										proof_size: 6208n,
									},
								},
							},
						},
					},
				},
				{
					type: "PolkadotXcm",
					value: {
						type: "FeesPaid",
						value: {
							paying: {
								parents: 0,
								interior: {
									type: "X1",
									value: {
										type: "AccountId32",
										value: {
											network: {
												type: "Kusama",
												value: undefined,
											},
											id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
										},
									},
								},
							},
							fees: [
								{
									id: {
										parents: 1,
										interior: {
											type: "Here",
											value: undefined,
										},
									},
									fun: {
										type: "Fungible",
										value: 3719827828n,
									},
								},
							],
						},
					},
				},
				{
					type: "PolkadotXcm",
					value: {
						type: "Sent",
						value: {
							origin: {
								parents: 0,
								interior: {
									type: "X1",
									value: {
										type: "AccountId32",
										value: {
											network: {
												type: "Kusama",
												value: undefined,
											},
											id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
										},
									},
								},
							},
							destination: {
								parents: 2,
								interior: {
									type: "X2",
									value: [
										{
											type: "GlobalConsensus",
											value: {
												type: "Polkadot",
												value: undefined,
											},
										},
										{
											type: "Parachain",
											value: 1000,
										},
									],
								},
							},
							message: [
								{
									type: "ReserveAssetDeposited",
									value: [
										{
											id: {
												parents: 2,
												interior: {
													type: "X1",
													value: {
														type: "GlobalConsensus",
														value: {
															type: "Kusama",
															value: undefined,
														},
													},
												},
											},
											fun: {
												type: "Fungible",
												value: 100000000000n,
											},
										},
									],
								},
								{
									type: "ClearOrigin",
									value: undefined,
								},
								{
									type: "BuyExecution",
									value: {
										fees: {
											id: {
												parents: 2,
												interior: {
													type: "X1",
													value: {
														type: "GlobalConsensus",
														value: {
															type: "Kusama",
															value: undefined,
														},
													},
												},
											},
											fun: {
												type: "Fungible",
												value: 100000000000n,
											},
										},
										weight_limit: {
											type: "Unlimited",
											value: undefined,
										},
									},
								},
								{
									type: "DepositAsset",
									value: {
										assets: {
											type: "Wild",
											value: {
												type: "AllCounted",
												value: 1,
											},
										},
										beneficiary: {
											parents: 0,
											interior: {
												type: "X1",
												value: {
													type: "AccountId32",
													value: {
														network: undefined,
														id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
													},
												},
											},
										},
									},
								},
							],
							message_id:
								"0xf932e35ce244167b98c7cfa6aec34fd2f1cb1a72801d93824b2c3d7ba9a8a70a",
						},
					},
				},
			],
			local_xcm: {
				type: "V5",
				value: [
					{
						type: "TransferAsset",
						value: {
							assets: [
								{
									id: {
										parents: 1,
										interior: {
											type: "Here",
											value: undefined,
										},
									},
									fun: {
										type: "Fungible",
										value: 100000000000n,
									},
								},
							],
							beneficiary: {
								parents: 2,
								interior: {
									type: "X2",
									value: [
										{
											type: "GlobalConsensus",
											value: {
												type: "Polkadot",
												value: undefined,
											},
										},
										{
											type: "Parachain",
											value: 1000,
										},
									],
								},
							},
						},
					},
				],
			},
			forwarded_xcms: [
				[
					{
						type: "V5",
						value: {
							parents: 1,
							interior: {
								type: "X1",
								value: {
									type: "Parachain",
									value: 1002,
								},
							},
						},
					},
					[
						{
							type: "V5",
							value: [
								{
									type: "UnpaidExecution",
									value: {
										weight_limit: {
											type: "Unlimited",
											value: undefined,
										},
										check_origin: undefined,
									},
								},
								{
									type: "ExportMessage",
									value: {
										network: {
											type: "Polkadot",
											value: undefined,
										},
										destination: {
											type: "X1",
											value: {
												type: "Parachain",
												value: 1000,
											},
										},
										xcm: [
											{
												type: "ReserveAssetDeposited",
												value: [
													{
														id: {
															parents: 2,
															interior: {
																type: "X1",
																value: {
																	type: "GlobalConsensus",
																	value: {
																		type: "Kusama",
																		value: undefined,
																	},
																},
															},
														},
														fun: {
															type: "Fungible",
															value: 100000000000n,
														},
													},
												],
											},
											{
												type: "ClearOrigin",
												value: undefined,
											},
											{
												type: "BuyExecution",
												value: {
													fees: {
														id: {
															parents: 2,
															interior: {
																type: "X1",
																value: {
																	type: "GlobalConsensus",
																	value: {
																		type: "Kusama",
																		value: undefined,
																	},
																},
															},
														},
														fun: {
															type: "Fungible",
															value: 100000000000n,
														},
													},
													weight_limit: {
														type: "Unlimited",
														value: undefined,
													},
												},
											},
											{
												type: "DepositAsset",
												value: {
													assets: {
														type: "Wild",
														value: {
															type: "AllCounted",
															value: 1,
														},
													},
													beneficiary: {
														parents: 0,
														interior: {
															type: "X1",
															value: {
																type: "AccountId32",
																value: {
																	network: undefined,
																	id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
																},
															},
														},
													},
												},
											},
											{
												type: "SetTopic",
												value:
													"0xf932e35ce244167b98c7cfa6aec34fd2f1cb1a72801d93824b2c3d7ba9a8a70a",
											},
										],
									},
								},
								{
									type: "SetTopic",
									value:
										"0xf932e35ce244167b98c7cfa6aec34fd2f1cb1a72801d93824b2c3d7ba9a8a70a",
								},
							],
						},
					],
				],
			],
		},
	},
	deliveryFees: {
		success: true,
		value: {
			type: "V5",
			value: [
				{
					id: {
						parents: 1,
						interior: {
							type: "Here",
							value: undefined,
						},
					},
					fun: {
						type: "Fungible",
						value: 3719827828n,
					},
				},
			],
		},
	},
	inbound: {
		origin: {
			type: "V5",
			value: {
				parents: 1,
				interior: {
					type: "X1",
					value: {
						type: "Parachain",
						value: 1002,
					},
				},
			},
		},
		message: {
			type: "V5",
			value: [
				{
					type: "DescendOrigin",
					value: {
						type: "X1",
						value: {
							type: "PalletInstance",
							value: 53,
						},
					},
				},
				{
					type: "UniversalOrigin",
					value: {
						type: "GlobalConsensus",
						value: {
							type: "Kusama",
							value: undefined,
						},
					},
				},
				{
					type: "DescendOrigin",
					value: {
						type: "X1",
						value: {
							type: "Parachain",
							value: 1000,
						},
					},
				},
				{
					type: "ReserveAssetDeposited",
					value: [
						{
							id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Kusama",
											value: undefined,
										},
									},
								},
							},
							fun: {
								type: "Fungible",
								value: 100000000000n,
							},
						},
					],
				},
				{
					type: "ClearOrigin",
					value: undefined,
				},
				{
					type: "BuyExecution",
					value: {
						fees: {
							id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Kusama",
											value: undefined,
										},
									},
								},
							},
							fun: {
								type: "Fungible",
								value: 100000000000n,
							},
						},
						weight_limit: {
							type: "Unlimited",
							value: undefined,
						},
					},
				},
				{
					type: "DepositAsset",
					value: {
						assets: {
							type: "Wild",
							value: {
								type: "AllCounted",
								value: 1,
							},
						},
						beneficiary: {
							parents: 0,
							interior: {
								type: "X1",
								value: {
									type: "AccountId32",
									value: {
										network: undefined,
										id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
									},
								},
							},
						},
					},
				},
				{
					type: "SetTopic",
					value:
						"0xf932e35ce244167b98c7cfa6aec34fd2f1cb1a72801d93824b2c3d7ba9a8a70a",
				},
			],
		},
	},
	destinationDryRun: {
		success: true,
		value: {
			execution_result: {
				type: "Complete",
				value: {
					used: {
						ref_time: 3667154000n,
						proof_size: 95220n,
					},
				},
			},
			emitted_events: [
				{
					type: "ForeignAssets",
					value: {
						type: "IssuedCredit",
						value: {
							asset_id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Kusama",
											value: undefined,
										},
									},
								},
							},
							amount: 100000000000n,
						},
					},
				},
				{
					type: "Balances",
					value: {
						type: "Withdraw",
						value: {
							who: "13R1jCReSA88A45FhMyGTUKtQF3HiSXEvV5Rz1CBcu9eNFVR",
							amount: 72044800n,
						},
					},
				},
				{
					type: "ForeignAssets",
					value: {
						type: "Deposited",
						value: {
							asset_id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Kusama",
											value: undefined,
										},
									},
								},
							},
							who: "13R1jCReSA88A45FhMyGTUKtQF3HiSXEvV5Rz1CBcu9eNFVR",
							amount: 1983497817n,
						},
					},
				},
				{
					type: "Revive",
					value: {
						type: "ContractEmitted",
						value: {
							contract: "0x0000000700000000000000000000000002200000",
							data: new Uint8Array([
								0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
								0, 0, 0, 0, 0, 0, 0, 118, 57, 198, 89,
							]),
							topics: [
								"0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
								"0x0000000000000000000000000000000000000000000000000000000000000000",
								"0x000000000000000000000000cdf600bcb8005dfb51d5b4a90b6b2455224cb6c0",
							],
						},
					},
				},
				{
					type: "AssetConversion",
					value: {
						type: "SwapCreditExecuted",
						value: {
							amount_in: 1983497817n,
							amount_out: 72044800n,
							path: [
								[
									{
										parents: 2,
										interior: {
											type: "X1",
											value: {
												type: "GlobalConsensus",
												value: {
													type: "Kusama",
													value: undefined,
												},
											},
										},
									},
									1983497817n,
								],
								[
									{
										parents: 1,
										interior: {
											type: "Here",
											value: undefined,
										},
									},
									72044800n,
								],
							],
						},
					},
				},
				{
					type: "ForeignAssets",
					value: {
						type: "Deposited",
						value: {
							asset_id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Kusama",
											value: undefined,
										},
									},
								},
							},
							who: "13UVJyLnbVp9RBZYFwFGyDvVd1y27Tt8tkntv6Q7JVPhFsTB",
							amount: 98016502183n,
						},
					},
				},
				{
					type: "Revive",
					value: {
						type: "ContractEmitted",
						value: {
							contract: "0x0000000700000000000000000000000002200000",
							data: new Uint8Array([
								0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
								0, 0, 0, 0, 0, 0, 22, 210, 61, 33, 167,
							]),
							topics: [
								"0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
								"0x0000000000000000000000000000000000000000000000000000000000000000",
								"0x0000000000000000000000008ddee436166f311ddeed36d714b08f512670d16e",
							],
						},
					},
				},
				{
					type: "Balances",
					value: {
						type: "Deposit",
						value: {
							who: "13UVJyLkAxdQn6zM3Gz49SmCLi8SZW3bdtm7DTY29ScavqW2",
							amount: 72044800n,
						},
					},
				},
			],
			forwarded_xcms: [],
		},
	},
};

export const ksmPolkadotToKusama: BridgeTransferFixture = {
	origin: "pah",
	destination: "kah",
	sender: "13cKp89Uh2yWgTG28JA1QEvPUMjEPKejqkjHKf9zqLiFKjH6",
	beneficiary: "13cKp89Uh2yWgTG28JA1QEvPUMjEPKejqkjHKf9zqLiFKjH6",
	amount: 100000000000n,
	args: {
		dest: {
			type: "V5",
			value: {
				parents: 2,
				interior: {
					type: "X2",
					value: [
						{
							type: "GlobalConsensus",
							value: {
								type: "Kusama",
								value: undefined,
							},
						},
						{
							type: "Parachain",
							value: 1000,
						},
					],
				},
			},
		},
		assets: {
			type: "V5",
			value: [
				{
					id: {
						parents: 2,
						interior: {
							type: "X1",
							value: {
								type: "GlobalConsensus",
								value: {
									type: "Kusama",
									value: undefined,
								},
							},
						},
					},
					fun: {
						type: "Fungible",
						value: 100000000000n,
					},
				},
			],
		},
		assets_transfer_type: {
			type: "DestinationReserve",
			value: undefined,
		},
		remote_fees_id: {
			type: "V5",
			value: {
				parents: 2,
				interior: {
					type: "X1",
					value: {
						type: "GlobalConsensus",
						value: {
							type: "Kusama",
							value: undefined,
						},
					},
				},
			},
		},
		fees_transfer_type: {
			type: "DestinationReserve",
			value: undefined,
		},
		custom_xcm_on_dest: {
			type: "V5",
			value: [
				{
					type: "DepositAsset",
					value: {
						assets: {
							type: "Wild",
							value: {
								type: "AllCounted",
								value: 1,
							},
						},
						beneficiary: {
							parents: 0,
							interior: {
								type: "X1",
								value: {
									type: "AccountId32",
									value: {
										network: undefined,
										id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
									},
								},
							},
						},
					},
				},
			],
		},
		weight_limit: {
			type: "Unlimited",
			value: undefined,
		},
	},
	originDryRun: {
		success: true,
		value: {
			execution_result: {
				success: true,
				value: {
					actual_weight: undefined,
					pays_fee: {
						type: "Yes",
						value: undefined,
					},
				},
			},
			emitted_events: [
				{
					type: "PolkadotXcm",
					value: {
						type: "Attempted",
						value: {
							outcome: {
								type: "Complete",
								value: {
									used: {
										ref_time: 410274000n,
										proof_size: 3786n,
									},
								},
							},
						},
					},
				},
				{
					type: "PolkadotXcm",
					value: {
						type: "FeesPaid",
						value: {
							paying: {
								parents: 0,
								interior: {
									type: "X1",
									value: {
										type: "AccountId32",
										value: {
											network: {
												type: "Polkadot",
												value: undefined,
											},
											id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
										},
									},
								},
							},
							fees: [
								{
									id: {
										parents: 1,
										interior: {
											type: "Here",
											value: undefined,
										},
									},
									fun: {
										type: "Fungible",
										value: 387990698n,
									},
								},
							],
						},
					},
				},
				{
					type: "PolkadotXcm",
					value: {
						type: "Sent",
						value: {
							origin: {
								parents: 0,
								interior: {
									type: "X1",
									value: {
										type: "AccountId32",
										value: {
											network: {
												type: "Polkadot",
												value: undefined,
											},
											id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
										},
									},
								},
							},
							destination: {
								parents: 2,
								interior: {
									type: "X2",
									value: [
										{
											type: "GlobalConsensus",
											value: {
												type: "Kusama",
												value: undefined,
											},
										},
										{
											type: "Parachain",
											value: 1000,
										},
									],
								},
							},
							message: [
								{
									type: "WithdrawAsset",
									value: [
										{
											id: {
												parents: 1,
												interior: {
													type: "Here",
													value: undefined,
												},
											},
											fun: {
												type: "Fungible",
												value: 100000000000n,
											},
										},
									],
								},
								{
									type: "ClearOrigin",
									value: undefined,
								},
								{
									type: "BuyExecution",
									value: {
										fees: {
											id: {
												parents: 1,
												interior: {
													type: "Here",
													value: undefined,
												},
											},
											fun: {
												type: "Fungible",
												value: 100000000000n,
											},
										},
										weight_limit: {
											type: "Unlimited",
											value: undefined,
										},
									},
								},
								{
									type: "DepositAsset",
									value: {
										assets: {
											type: "Wild",
											value: {
												type: "AllCounted",
												value: 1,
											},
										},
										beneficiary: {
											parents: 0,
											interior: {
												type: "X1",
												value: {
													type: "AccountId32",
													value: {
														network: undefined,
														id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
													},
												},
											},
										},
									},
								},
							],
							message_id:
								"0xa4c86fdad2b3e4d98ed4670e55243922d5bcced99ad187a81d054b9c46ce675a",
						},
					},
				},
			],
			local_xcm: {
				type: "V5",
				value: [
					{
						type: "WithdrawAsset",
						value: [
							{
								id: {
									parents: 2,
									interior: {
										type: "X1",
										value: {
											type: "GlobalConsensus",
											value: {
												type: "Kusama",
												value: undefined,
											},
										},
									},
								},
								fun: {
									type: "Fungible",
									value: 100000000000n,
								},
							},
						],
					},
					{
						type: "BurnAsset",
						value: [
							{
								id: {
									parents: 2,
									interior: {
										type: "X1",
										value: {
											type: "GlobalConsensus",
											value: {
												type: "Kusama",
												value: undefined,
											},
										},
									},
								},
								fun: {
									type: "Fungible",
									value: 100000000000n,
								},
							},
						],
					},
				],
			},
			forwarded_xcms: [
				[
					{
						type: "V5",
						value: {
							parents: 1,
							interior: {
								type: "X1",
								value: {
									type: "Parachain",
									value: 1002,
								},
							},
						},
					},
					[
						{
							type: "V5",
							value: [
								{
									type: "UnpaidExecution",
									value: {
										weight_limit: {
											type: "Unlimited",
											value: undefined,
										},
										check_origin: undefined,
									},
								},
								{
									type: "ExportMessage",
									value: {
										network: {
											type: "Kusama",
											value: undefined,
										},
										destination: {
											type: "X1",
											value: {
												type: "Parachain",
												value: 1000,
											},
										},
										xcm: [
											{
												type: "WithdrawAsset",
												value: [
													{
														id: {
															parents: 1,
															interior: {
																type: "Here",
																value: undefined,
															},
														},
														fun: {
															type: "Fungible",
															value: 100000000000n,
														},
													},
												],
											},
											{
												type: "ClearOrigin",
												value: undefined,
											},
											{
												type: "BuyExecution",
												value: {
													fees: {
														id: {
															parents: 1,
															interior: {
																type: "Here",
																value: undefined,
															},
														},
														fun: {
															type: "Fungible",
															value: 100000000000n,
														},
													},
													weight_limit: {
														type: "Unlimited",
														value: undefined,
													},
												},
											},
											{
												type: "DepositAsset",
												value: {
													assets: {
														type: "Wild",
														value: {
															type: "AllCounted",
															value: 1,
														},
													},
													beneficiary: {
														parents: 0,
														interior: {
															type: "X1",
															value: {
																type: "AccountId32",
																value: {
																	network: undefined,
																	id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
																},
															},
														},
													},
												},
											},
											{
												type: "SetTopic",
												value:
													"0xa4c86fdad2b3e4d98ed4670e55243922d5bcced99ad187a81d054b9c46ce675a",
											},
										],
									},
								},
								{
									type: "SetTopic",
									value:
										"0xa4c86fdad2b3e4d98ed4670e55243922d5bcced99ad187a81d054b9c46ce675a",
								},
							],
						},
					],
				],
			],
		},
	},
	deliveryFees: {
		success: true,
		value: {
			type: "V5",
			value: [
				{
					id: {
						parents: 1,
						interior: {
							type: "Here",
							value: undefined,
						},
					},
					fun: {
						type: "Fungible",
						value: 387990698n,
					},
				},
			],
		},
	},
	inbound: {
		origin: {
			type: "V5",
			value: {
				parents: 1,
				interior: {
					type: "X1",
					value: {
						type: "Parachain",
						value: 1002,
					},
				},
			},
		},
		message: {
			type: "V5",
			value: [
				{
					type: "DescendOrigin",
					value: {
						type: "X1",
						value: {
							type: "PalletInstance",
							value: 53,
						},
					},
				},
				{
					type: "UniversalOrigin",
					value: {
						type: "GlobalConsensus",
						value: {
							type: "Polkadot",
							value: undefined,
						},
					},
				},
				{
					type: "DescendOrigin",
					value: {
						type: "X1",
						value: {
							type: "Parachain",
							value: 1000,
						},
					},
				},
				{
					type: "WithdrawAsset",
					value: [
						{
							id: {
								parents: 1,
								interior: {
									type: "Here",
									value: undefined,
								},
							},
							fun: {
								type: "Fungible",
								value: 100000000000n,
							},
						},
					],
				},
				{
					type: "ClearOrigin",
					value: undefined,
				},
				{
					type: "BuyExecution",
					value: {
						fees: {
							id: {
								parents: 1,
								interior: {
									type: "Here",
									value: undefined,
								},
							},
							fun: {
								type: "Fungible",
								value: 100000000000n,
							},
						},
						weight_limit: {
							type: "Unlimited",
							value: undefined,
						},
					},
				},
				{
					type: "DepositAsset",
					value: {
						assets: {
							type: "Wild",
							value: {
								type: "AllCounted",
								value: 1,
							},
						},
						beneficiary: {
							parents: 0,
							interior: {
								type: "X1",
								value: {
									type: "AccountId32",
									value: {
										network: undefined,
										id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
									},
								},
							},
						},
					},
				},
				{
					type: "SetTopic",
					value:
						"0xa4c86fdad2b3e4d98ed4670e55243922d5bcced99ad187a81d054b9c46ce675a",
				},
			],
		},
	},
	destinationDryRun: {
		success: true,
		value: {
			execution_result: {
				type: "Complete",
				value: {
					used: {
						ref_time: 3754302000n,
						proof_size: 92128n,
					},
				},
			},
			emitted_events: [
				{
					type: "Balances",
					value: {
						type: "Withdraw",
						value: {
							who: "FwGjEp7GXJXT9NjH8r4sqdyd8XZVogbxSs3iFakx4wFwJ5Y",
							amount: 100000000000n,
						},
					},
				},
				{
					type: "Balances",
					value: {
						type: "Deposit",
						value: {
							who: "FBeL7EHTcixza4wwMv4A3TEmL1pVgunDdqYZ2Sbm3uDtFjD",
							amount: 99530308046n,
						},
					},
				},
				{
					type: "Balances",
					value: {
						type: "Deposit",
						value: {
							who: "F3opxRUwkBj1LqjZ7DyiHCRh9Z4zVPLaVjoxfD5ddbip8mt",
							amount: 469691954n,
						},
					},
				},
			],
			forwarded_xcms: [],
		},
	},
};

export const dotPolkadotToKusama: BridgeTransferFixture = {
	origin: "pah",
	destination: "kah",
	sender: "13cKp89Uh2yWgTG28JA1QEvPUMjEPKejqkjHKf9zqLiFKjH6",
	beneficiary: "13cKp89Uh2yWgTG28JA1QEvPUMjEPKejqkjHKf9zqLiFKjH6",
	amount: 10000000000n,
	args: {
		dest: {
			type: "V5",
			value: {
				parents: 2,
				interior: {
					type: "X2",
					value: [
						{
							type: "GlobalConsensus",
							value: {
								type: "Kusama",
								value: undefined,
							},
						},
						{
							type: "Parachain",
							value: 1000,
						},
					],
				},
			},
		},
		assets: {
			type: "V5",
			value: [
				{
					id: {
						parents: 1,
						interior: {
							type: "Here",
							value: undefined,
						},
					},
					fun: {
						type: "Fungible",
						value: 10000000000n,
					},
				},
			],
		},
		assets_transfer_type: {
			type: "LocalReserve",
			value: undefined,
		},
		remote_fees_id: {
			type: "V5",
			value: {
				parents: 1,
				interior: {
					type: "Here",
					value: undefined,
				},
			},
		},
		fees_transfer_type: {
			type: "LocalReserve",
			value: undefined,
		},
		custom_xcm_on_dest: {
			type: "V5",
			value: [
				{
					type: "DepositAsset",
					value: {
						assets: {
							type: "Wild",
							value: {
								type: "AllCounted",
								value: 1,
							},
						},
						beneficiary: {
							parents: 0,
							interior: {
								type: "X1",
								value: {
									type: "AccountId32",
									value: {
										network: undefined,
										id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
									},
								},
							},
						},
					},
				},
			],
		},
		weight_limit: {
			type: "Unlimited",
			value: undefined,
		},
	},
	originDryRun: {
		success: true,
		value: {
			execution_result: {
				success: true,
				value: {
					actual_weight: undefined,
					pays_fee: {
						type: "Yes",
						value: undefined,
					},
				},
			},
			emitted_events: [
				{
					type: "PolkadotXcm",
					value: {
						type: "Attempted",
						value: {
							outcome: {
								type: "Complete",
								value: {
									used: {
										ref_time: 328165000n,
										proof_size: 6208n,
									},
								},
							},
						},
					},
				},
				{
					type: "PolkadotXcm",
					value: {
						type: "FeesPaid",
						value: {
							paying: {
								parents: 0,
								interior: {
									type: "X1",
									value: {
										type: "AccountId32",
										value: {
											network: {
												type: "Polkadot",
												value: undefined,
											},
											id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
										},
									},
								},
							},
							fees: [
								{
									id: {
										parents: 1,
										interior: {
											type: "Here",
											value: undefined,
										},
									},
									fun: {
										type: "Fungible",
										value: 388257362n,
									},
								},
							],
						},
					},
				},
				{
					type: "PolkadotXcm",
					value: {
						type: "Sent",
						value: {
							origin: {
								parents: 0,
								interior: {
									type: "X1",
									value: {
										type: "AccountId32",
										value: {
											network: {
												type: "Polkadot",
												value: undefined,
											},
											id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
										},
									},
								},
							},
							destination: {
								parents: 2,
								interior: {
									type: "X2",
									value: [
										{
											type: "GlobalConsensus",
											value: {
												type: "Kusama",
												value: undefined,
											},
										},
										{
											type: "Parachain",
											value: 1000,
										},
									],
								},
							},
							message: [
								{
									type: "ReserveAssetDeposited",
									value: [
										{
											id: {
												parents: 2,
												interior: {
													type: "X1",
													value: {
														type: "GlobalConsensus",
														value: {
															type: "Polkadot",
															value: undefined,
														},
													},
												},
											},
											fun: {
												type: "Fungible",
												value: 10000000000n,
											},
										},
									],
								},
								{
									type: "ClearOrigin",
									value: undefined,
								},
								{
									type: "BuyExecution",
									value: {
										fees: {
											id: {
												parents: 2,
												interior: {
													type: "X1",
													value: {
														type: "GlobalConsensus",
														value: {
															type: "Polkadot",
															value: undefined,
														},
													},
												},
											},
											fun: {
												type: "Fungible",
												value: 10000000000n,
											},
										},
										weight_limit: {
											type: "Unlimited",
											value: undefined,
										},
									},
								},
								{
									type: "DepositAsset",
									value: {
										assets: {
											type: "Wild",
											value: {
												type: "AllCounted",
												value: 1,
											},
										},
										beneficiary: {
											parents: 0,
											interior: {
												type: "X1",
												value: {
													type: "AccountId32",
													value: {
														network: undefined,
														id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
													},
												},
											},
										},
									},
								},
							],
							message_id:
								"0xe3fe523a94e982eb585206d7196af9dba536b61a4bf65e16ee0eae31f6419558",
						},
					},
				},
			],
			local_xcm: {
				type: "V5",
				value: [
					{
						type: "TransferAsset",
						value: {
							assets: [
								{
									id: {
										parents: 1,
										interior: {
											type: "Here",
											value: undefined,
										},
									},
									fun: {
										type: "Fungible",
										value: 10000000000n,
									},
								},
							],
							beneficiary: {
								parents: 2,
								interior: {
									type: "X2",
									value: [
										{
											type: "GlobalConsensus",
											value: {
												type: "Kusama",
												value: undefined,
											},
										},
										{
											type: "Parachain",
											value: 1000,
										},
									],
								},
							},
						},
					},
				],
			},
			forwarded_xcms: [
				[
					{
						type: "V5",
						value: {
							parents: 1,
							interior: {
								type: "X1",
								value: {
									type: "Parachain",
									value: 1002,
								},
							},
						},
					},
					[
						{
							type: "V5",
							value: [
								{
									type: "UnpaidExecution",
									value: {
										weight_limit: {
											type: "Unlimited",
											value: undefined,
										},
										check_origin: undefined,
									},
								},
								{
									type: "ExportMessage",
									value: {
										network: {
											type: "Kusama",
											value: undefined,
										},
										destination: {
											type: "X1",
											value: {
												type: "Parachain",
												value: 1000,
											},
										},
										xcm: [
											{
												type: "ReserveAssetDeposited",
												value: [
													{
														id: {
															parents: 2,
															interior: {
																type: "X1",
																value: {
																	type: "GlobalConsensus",
																	value: {
																		type: "Polkadot",
																		value: undefined,
																	},
																},
															},
														},
														fun: {
															type: "Fungible",
															value: 10000000000n,
														},
													},
												],
											},
											{
												type: "ClearOrigin",
												value: undefined,
											},
											{
												type: "BuyExecution",
												value: {
													fees: {
														id: {
															parents: 2,
															interior: {
																type: "X1",
																value: {
																	type: "GlobalConsensus",
																	value: {
																		type: "Polkadot",
																		value: undefined,
																	},
																},
															},
														},
														fun: {
															type: "Fungible",
															value: 10000000000n,
														},
													},
													weight_limit: {
														type: "Unlimited",
														value: undefined,
													},
												},
											},
											{
												type: "DepositAsset",
												value: {
													assets: {
														type: "Wild",
														value: {
															type: "AllCounted",
															value: 1,
														},
													},
													beneficiary: {
														parents: 0,
														interior: {
															type: "X1",
															value: {
																type: "AccountId32",
																value: {
																	network: undefined,
																	id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
																},
															},
														},
													},
												},
											},
											{
												type: "SetTopic",
												value:
													"0xe3fe523a94e982eb585206d7196af9dba536b61a4bf65e16ee0eae31f6419558",
											},
										],
									},
								},
								{
									type: "SetTopic",
									value:
										"0xe3fe523a94e982eb585206d7196af9dba536b61a4bf65e16ee0eae31f6419558",
								},
							],
						},
					],
				],
			],
		},
	},
	deliveryFees: {
		success: true,
		value: {
			type: "V5",
			value: [
				{
					id: {
						parents: 1,
						interior: {
							type: "Here",
							value: undefined,
						},
					},
					fun: {
						type: "Fungible",
						value: 388257362n,
					},
				},
			],
		},
	},
	inbound: {
		origin: {
			type: "V5",
			value: {
				parents: 1,
				interior: {
					type: "X1",
					value: {
						type: "Parachain",
						value: 1002,
					},
				},
			},
		},
		message: {
			type: "V5",
			value: [
				{
					type: "DescendOrigin",
					value: {
						type: "X1",
						value: {
							type: "PalletInstance",
							value: 53,
						},
					},
				},
				{
					type: "UniversalOrigin",
					value: {
						type: "GlobalConsensus",
						value: {
							type: "Polkadot",
							value: undefined,
						},
					},
				},
				{
					type: "DescendOrigin",
					value: {
						type: "X1",
						value: {
							type: "Parachain",
							value: 1000,
						},
					},
				},
				{
					type: "ReserveAssetDeposited",
					value: [
						{
							id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Polkadot",
											value: undefined,
										},
									},
								},
							},
							fun: {
								type: "Fungible",
								value: 10000000000n,
							},
						},
					],
				},
				{
					type: "ClearOrigin",
					value: undefined,
				},
				{
					type: "BuyExecution",
					value: {
						fees: {
							id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Polkadot",
											value: undefined,
										},
									},
								},
							},
							fun: {
								type: "Fungible",
								value: 10000000000n,
							},
						},
						weight_limit: {
							type: "Unlimited",
							value: undefined,
						},
					},
				},
				{
					type: "DepositAsset",
					value: {
						assets: {
							type: "Wild",
							value: {
								type: "AllCounted",
								value: 1,
							},
						},
						beneficiary: {
							parents: 0,
							interior: {
								type: "X1",
								value: {
									type: "AccountId32",
									value: {
										network: undefined,
										id: "0x7369626cf2070000000000000000000000000000000000000000000000000000",
									},
								},
							},
						},
					},
				},
				{
					type: "SetTopic",
					value:
						"0xe3fe523a94e982eb585206d7196af9dba536b61a4bf65e16ee0eae31f6419558",
				},
			],
		},
	},
	destinationDryRun: {
		success: true,
		value: {
			execution_result: {
				type: "Complete",
				value: {
					used: {
						ref_time: 3673113000n,
						proof_size: 95552n,
					},
				},
			},
			emitted_events: [
				{
					type: "ForeignAssets",
					value: {
						type: "IssuedCredit",
						value: {
							asset_id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Polkadot",
											value: undefined,
										},
									},
								},
							},
							amount: 10000000000n,
						},
					},
				},
				{
					type: "Balances",
					value: {
						type: "Withdraw",
						value: {
							who: "HbJnJy2Jg81pAytZogkz1qCzfyQvgq9VCrLaL5jK79jdtLJ",
							amount: 487148376n,
						},
					},
				},
				{
					type: "ForeignAssets",
					value: {
						type: "Deposited",
						value: {
							asset_id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Polkadot",
											value: undefined,
										},
									},
								},
							},
							who: "HbJnJy2Jg81pAytZogkz1qCzfyQvgq9VCrLaL5jK79jdtLJ",
							amount: 17934926n,
						},
					},
				},
				{
					type: "Revive",
					value: {
						type: "ContractEmitted",
						value: {
							contract: "0x0000001200000000000000000000000002200000",
							data: new Uint8Array([
								0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
								0, 0, 0, 0, 0, 0, 0, 1, 17, 170, 78,
							]),
							topics: [
								"0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
								"0x0000000000000000000000000000000000000000000000000000000000000000",
								"0x000000000000000000000000aa9fd2a84ea6ff58b51bff870bf13c98f3bf37e2",
							],
						},
					},
				},
				{
					type: "AssetConversion",
					value: {
						type: "SwapCreditExecuted",
						value: {
							amount_in: 17934926n,
							amount_out: 487148376n,
							path: [
								[
									{
										parents: 2,
										interior: {
											type: "X1",
											value: {
												type: "GlobalConsensus",
												value: {
													type: "Polkadot",
													value: undefined,
												},
											},
										},
									},
									17934926n,
								],
								[
									{
										parents: 1,
										interior: {
											type: "Here",
											value: undefined,
										},
									},
									487148376n,
								],
							],
						},
					},
				},
				{
					type: "ForeignAssets",
					value: {
						type: "Deposited",
						value: {
							asset_id: {
								parents: 2,
								interior: {
									type: "X1",
									value: {
										type: "GlobalConsensus",
										value: {
											type: "Polkadot",
											value: undefined,
										},
									},
								},
							},
							who: "FBeL7EHTcixza4wwMv4A3TEmL1pVgunDdqYZ2Sbm3uDtFjD",
							amount: 9982065074n,
						},
					},
				},
				{
					type: "Revive",
					value: {
						type: "ContractEmitted",
						value: {
							contract: "0x0000001200000000000000000000000002200000",
							data: new Uint8Array([
								0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
								0, 0, 0, 0, 0, 0, 2, 82, 250, 57, 178,
							]),
							topics: [
								"0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
								"0x0000000000000000000000000000000000000000000000000000000000000000",
								"0x000000000000000000000000212c3fa69a14a404575cb93a895a5cc663f68681",
							],
						},
					},
				},
				{
					type: "Balances",
					value: {
						type: "Deposit",
						value: {
							who: "F3opxRUwkBj1LqjZ7DyiHCRh9Z4zVPLaVjoxfD5ddbip8mt",
							amount: 487148376n,
						},
					},
				},
			],
			forwarded_xcms: [],
		},
	},
};

export const dotKusamaToPolkadot: BridgeTransferFixture = {
	origin: "kah",
	destination: "pah",
	sender: "F3opxRbN5ZbjJNU511Kj2TLuzFcDq9BGduA9TgiECafpg29",
	beneficiary: "F3opxRbN5ZbjJNU511Kj2TLuzFcDq9BGduA9TgiECafpg29",
	amount: 10000000000n,
	args: {
		dest: {
			type: "V5",
			value: {
				parents: 2,
				interior: {
					type: "X2",
					value: [
						{
							type: "GlobalConsensus",
							value: {
								type: "Polkadot",
								value: undefined,
							},
						},
						{
							type: "Parachain",
							value: 1000,
						},
					],
				},
			},
		},
		assets: {
			type: "V5",
			value: [
				{
					id: {
						parents: 2,
						interior: {
							type: "X1",
							value: {
								type: "GlobalConsensus",
								value: {
									type: "Polkadot",
									value: undefined,
								},
							},
						},
					},
					fun: {
						type: "Fungible",
						value: 10000000000n,
					},
				},
			],
		},
		assets_transfer_type: {
			type: "DestinationReserve",
			value: undefined,
		},
		remote_fees_id: {
			type: "V5",
			value: {
				parents: 2,
				interior: {
					type: "X1",
					value: {
						type: "GlobalConsensus",
						value: {
							type: "Polkadot",
							value: undefined,
						},
					},
				},
			},
		},
		fees_transfer_type: {
			type: "DestinationReserve",
			value: undefined,
		},
		custom_xcm_on_dest: {
			type: "V5",
			value: [
				{
					type: "DepositAsset",
					value: {
						assets: {
							type: "Wild",
							value: {
								type: "AllCounted",
								value: 1,
							},
						},
						beneficiary: {
							parents: 0,
							interior: {
								type: "X1",
								value: {
									type: "AccountId32",
									value: {
										network: undefined,
										id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
									},
								},
							},
						},
					},
				},
			],
		},
		weight_limit: {
			type: "Unlimited",
			value: undefined,
		},
	},
	originDryRun: {
		success: true,
		value: {
			execution_result: {
				success: true,
				value: {
					actual_weight: undefined,
					pays_fee: {
						type: "Yes",
						value: undefined,
					},
				},
			},
			emitted_events: [
				{
					type: "PolkadotXcm",
					value: {
						type: "Attempted",
						value: {
							outcome: {
								type: "Complete",
								value: {
									used: {
										ref_time: 200346000n,
										proof_size: 3675n,
									},
								},
							},
						},
					},
				},
				{
					type: "PolkadotXcm",
					value: {
						type: "FeesPaid",
						value: {
							paying: {
								parents: 0,
								interior: {
									type: "X1",
									value: {
										type: "AccountId32",
										value: {
											network: {
												type: "Kusama",
												value: undefined,
											},
											id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
										},
									},
								},
							},
							fees: [
								{
									id: {
										parents: 1,
										interior: {
											type: "Here",
											value: undefined,
										},
									},
									fun: {
										type: "Fungible",
										value: 3714494496n,
									},
								},
							],
						},
					},
				},
				{
					type: "PolkadotXcm",
					value: {
						type: "Sent",
						value: {
							origin: {
								parents: 0,
								interior: {
									type: "X1",
									value: {
										type: "AccountId32",
										value: {
											network: {
												type: "Kusama",
												value: undefined,
											},
											id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
										},
									},
								},
							},
							destination: {
								parents: 2,
								interior: {
									type: "X2",
									value: [
										{
											type: "GlobalConsensus",
											value: {
												type: "Polkadot",
												value: undefined,
											},
										},
										{
											type: "Parachain",
											value: 1000,
										},
									],
								},
							},
							message: [
								{
									type: "WithdrawAsset",
									value: [
										{
											id: {
												parents: 1,
												interior: {
													type: "Here",
													value: undefined,
												},
											},
											fun: {
												type: "Fungible",
												value: 10000000000n,
											},
										},
									],
								},
								{
									type: "ClearOrigin",
									value: undefined,
								},
								{
									type: "BuyExecution",
									value: {
										fees: {
											id: {
												parents: 1,
												interior: {
													type: "Here",
													value: undefined,
												},
											},
											fun: {
												type: "Fungible",
												value: 10000000000n,
											},
										},
										weight_limit: {
											type: "Unlimited",
											value: undefined,
										},
									},
								},
								{
									type: "DepositAsset",
									value: {
										assets: {
											type: "Wild",
											value: {
												type: "AllCounted",
												value: 1,
											},
										},
										beneficiary: {
											parents: 0,
											interior: {
												type: "X1",
												value: {
													type: "AccountId32",
													value: {
														network: undefined,
														id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
													},
												},
											},
										},
									},
								},
							],
							message_id:
								"0x66604b2562f4cfac745572cca27b883bc4ac6cdf21d51c63aeae1e2f99fa4350",
						},
					},
				},
			],
			local_xcm: {
				type: "V5",
				value: [
					{
						type: "WithdrawAsset",
						value: [
							{
								id: {
									parents: 2,
									interior: {
										type: "X1",
										value: {
											type: "GlobalConsensus",
											value: {
												type: "Polkadot",
												value: undefined,
											},
										},
									},
								},
								fun: {
									type: "Fungible",
									value: 10000000000n,
								},
							},
						],
					},
					{
						type: "BurnAsset",
						value: [
							{
								id: {
									parents: 2,
									interior: {
										type: "X1",
										value: {
											type: "GlobalConsensus",
											value: {
												type: "Polkadot",
												value: undefined,
											},
										},
									},
								},
								fun: {
									type: "Fungible",
									value: 10000000000n,
								},
							},
						],
					},
				],
			},
			forwarded_xcms: [
				[
					{
						type: "V5",
						value: {
							parents: 1,
							interior: {
								type: "X1",
								value: {
									type: "Parachain",
									value: 1002,
								},
							},
						},
					},
					[
						{
							type: "V5",
							value: [
								{
									type: "UnpaidExecution",
									value: {
										weight_limit: {
											type: "Unlimited",
											value: undefined,
										},
										check_origin: undefined,
									},
								},
								{
									type: "ExportMessage",
									value: {
										network: {
											type: "Polkadot",
											value: undefined,
										},
										destination: {
											type: "X1",
											value: {
												type: "Parachain",
												value: 1000,
											},
										},
										xcm: [
											{
												type: "WithdrawAsset",
												value: [
													{
														id: {
															parents: 1,
															interior: {
																type: "Here",
																value: undefined,
															},
														},
														fun: {
															type: "Fungible",
															value: 10000000000n,
														},
													},
												],
											},
											{
												type: "ClearOrigin",
												value: undefined,
											},
											{
												type: "BuyExecution",
												value: {
													fees: {
														id: {
															parents: 1,
															interior: {
																type: "Here",
																value: undefined,
															},
														},
														fun: {
															type: "Fungible",
															value: 10000000000n,
														},
													},
													weight_limit: {
														type: "Unlimited",
														value: undefined,
													},
												},
											},
											{
												type: "DepositAsset",
												value: {
													assets: {
														type: "Wild",
														value: {
															type: "AllCounted",
															value: 1,
														},
													},
													beneficiary: {
														parents: 0,
														interior: {
															type: "X1",
															value: {
																type: "AccountId32",
																value: {
																	network: undefined,
																	id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
																},
															},
														},
													},
												},
											},
											{
												type: "SetTopic",
												value:
													"0x66604b2562f4cfac745572cca27b883bc4ac6cdf21d51c63aeae1e2f99fa4350",
											},
										],
									},
								},
								{
									type: "SetTopic",
									value:
										"0x66604b2562f4cfac745572cca27b883bc4ac6cdf21d51c63aeae1e2f99fa4350",
								},
							],
						},
					],
				],
			],
		},
	},
	deliveryFees: {
		success: true,
		value: {
			type: "V5",
			value: [
				{
					id: {
						parents: 1,
						interior: {
							type: "Here",
							value: undefined,
						},
					},
					fun: {
						type: "Fungible",
						value: 3714494496n,
					},
				},
			],
		},
	},
	inbound: {
		origin: {
			type: "V5",
			value: {
				parents: 1,
				interior: {
					type: "X1",
					value: {
						type: "Parachain",
						value: 1002,
					},
				},
			},
		},
		message: {
			type: "V5",
			value: [
				{
					type: "DescendOrigin",
					value: {
						type: "X1",
						value: {
							type: "PalletInstance",
							value: 53,
						},
					},
				},
				{
					type: "UniversalOrigin",
					value: {
						type: "GlobalConsensus",
						value: {
							type: "Kusama",
							value: undefined,
						},
					},
				},
				{
					type: "DescendOrigin",
					value: {
						type: "X1",
						value: {
							type: "Parachain",
							value: 1000,
						},
					},
				},
				{
					type: "WithdrawAsset",
					value: [
						{
							id: {
								parents: 1,
								interior: {
									type: "Here",
									value: undefined,
								},
							},
							fun: {
								type: "Fungible",
								value: 10000000000n,
							},
						},
					],
				},
				{
					type: "ClearOrigin",
					value: undefined,
				},
				{
					type: "BuyExecution",
					value: {
						fees: {
							id: {
								parents: 1,
								interior: {
									type: "Here",
									value: undefined,
								},
							},
							fun: {
								type: "Fungible",
								value: 10000000000n,
							},
						},
						weight_limit: {
							type: "Unlimited",
							value: undefined,
						},
					},
				},
				{
					type: "DepositAsset",
					value: {
						assets: {
							type: "Wild",
							value: {
								type: "AllCounted",
								value: 1,
							},
						},
						beneficiary: {
							parents: 0,
							interior: {
								type: "X1",
								value: {
									type: "AccountId32",
									value: {
										network: undefined,
										id: "0x6d6f646c70792f74727372790000000000000000000000000000000000000000",
									},
								},
							},
						},
					},
				},
				{
					type: "SetTopic",
					value:
						"0x66604b2562f4cfac745572cca27b883bc4ac6cdf21d51c63aeae1e2f99fa4350",
				},
			],
		},
	},
	destinationDryRun: {
		success: true,
		value: {
			execution_result: {
				type: "Complete",
				value: {
					used: {
						ref_time: 3960099000n,
						proof_size: 91907n,
					},
				},
			},
			emitted_events: [
				{
					type: "Balances",
					value: {
						type: "Withdraw",
						value: {
							who: "12GvRkNCmXFuaaziTJ2ZKAfa7MArKfLT2HYvLjQuepP3JuHf",
							amount: 10000000000n,
						},
					},
				},
				{
					type: "Balances",
					value: {
						type: "Deposit",
						value: {
							who: "13UVJyLnbVp9RBZYFwFGyDvVd1y27Tt8tkntv6Q7JVPhFsTB",
							amount: 9930461863n,
						},
					},
				},
				{
					type: "Balances",
					value: {
						type: "Deposit",
						value: {
							who: "13UVJyLkAxdQn6zM3Gz49SmCLi8SZW3bdtm7DTY29ScavqW2",
							amount: 69538137n,
						},
					},
				},
			],
			forwarded_xcms: [],
		},
	},
};

export const ksmPolkadotToKusamaWithoutDot: BridgeTransferFixture = {
	origin: "pah",
	destination: "kah",
	sender: "1Yq6hbshHAmK8Snc2BpSKotySbW1EJY7mwVDgyxfT3v3p2p",
	beneficiary: "1Yq6hbshHAmK8Snc2BpSKotySbW1EJY7mwVDgyxfT3v3p2p",
	amount: 100000000000n,
	args: {
		dest: {
			type: "V5",
			value: {
				parents: 2,
				interior: {
					type: "X2",
					value: [
						{
							type: "GlobalConsensus",
							value: {
								type: "Kusama",
								value: undefined,
							},
						},
						{
							type: "Parachain",
							value: 1000,
						},
					],
				},
			},
		},
		assets: {
			type: "V5",
			value: [
				{
					id: {
						parents: 2,
						interior: {
							type: "X1",
							value: {
								type: "GlobalConsensus",
								value: {
									type: "Kusama",
									value: undefined,
								},
							},
						},
					},
					fun: {
						type: "Fungible",
						value: 100000000000n,
					},
				},
			],
		},
		assets_transfer_type: {
			type: "DestinationReserve",
			value: undefined,
		},
		remote_fees_id: {
			type: "V5",
			value: {
				parents: 2,
				interior: {
					type: "X1",
					value: {
						type: "GlobalConsensus",
						value: {
							type: "Kusama",
							value: undefined,
						},
					},
				},
			},
		},
		fees_transfer_type: {
			type: "DestinationReserve",
			value: undefined,
		},
		custom_xcm_on_dest: {
			type: "V5",
			value: [
				{
					type: "DepositAsset",
					value: {
						assets: {
							type: "Wild",
							value: {
								type: "AllCounted",
								value: 1,
							},
						},
						beneficiary: {
							parents: 0,
							interior: {
								type: "X1",
								value: {
									type: "AccountId32",
									value: {
										network: undefined,
										id: "0x18468550ee0db19062306c5b55522cc43210f16996f06192f86d13f4cc8b0347",
									},
								},
							},
						},
					},
				},
			],
		},
		weight_limit: {
			type: "Unlimited",
			value: undefined,
		},
	},
	originDryRun: {
		success: true,
		value: {
			execution_result: {
				success: false,
				value: {
					post_info: {
						actual_weight: undefined,
						pays_fee: {
							type: "Yes",
							value: undefined,
						},
					},
					error: {
						type: "Module",
						value: {
							type: "PolkadotXcm",
							value: {
								type: "FeesNotMet",
								value: undefined,
							},
						},
					},
				},
			},
			emitted_events: [],
			local_xcm: undefined,
			forwarded_xcms: [],
		},
	},
	deliveryFees: null,
	inbound: null,
	destinationDryRun: null,
};
