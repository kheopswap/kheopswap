# kheopswap.xyz

[https://kheopswap.xyz](https://kheopswap.xyz) - A decentralized exchange for seamless swaps on the Polkadot Asset Hub.

## Development

```bash
corepack enable

pnpm install

# optionally, update PAPI metadata from live networks
# pnpm papi update

pnpm dev
```

A daily workflow opens one `Runtime upgrades` issue that lists every chain whose runtime differs from the committed metadata, and updates it while it stays open.

## Brand assets

`web/public/logo.svg` is the only hand-edited brand file. Paint its body with `currentColor` and its accent with exactly `var(--logo-accent,#a78bfa)`: the header inlines the file and sets the accent to the theme's primary colour, and the generator swaps both for fixed colours. After you change it, run `pnpm generate-brand-assets` to regenerate the favicons, app icons and `safari-pinned-tab.svg`.

## Coding agents

Project instructions for coding agents live in [`AGENTS.md`](AGENTS.md).

Maintainers work with [pstack](https://github.com/michael-denyer/pstack-claude). In Claude Code:

```text
/plugin marketplace add michael-denyer/pstack-claude
/plugin install pstack@pstack-claude
```

In Codex:

```bash
codex plugin marketplace add michael-denyer/pstack-claude
codex plugin add pstack@pstack-claude
```

Other harnesses can follow pstack's [shared skills installation](https://github.com/michael-denyer/pstack-claude/blob/main/docs/reference.md#shared-skills-installation).

## Token registry maintenance

Token snapshots are maintained by `pnpm fetch-tokens` (locally) and by the scheduled CI workflow.

- `web/src/registry/tokens/generated/tokens.[chainId].json` files are **automatically generated**, one per Asset Hub and one for Hydration.
- These generated files should **never be modified manually**.
- Manual token edits belong only in `web/src/registry/tokens/tokens-overrides.yaml`.
- Tokens listed on CoinGecko are marked verified and get their CoinGecko logo: Hydration and Polkadot Asset Hub assets by asset id, Ethereum-bridged assets by contract address.
- Hydration assets that mirror an Asset Hub token show that token's logo and are verified when it is verified or native.

### Override rules

- Every override entry must target a token by exact `id`.
- The `id` must match an existing generated token id.
- Typical maintenance flow:
  1. Find/copy the token `id` from `tokens.[chainId].json`.
  2. Add/update the corresponding entry in `tokens-overrides.yaml`.
  3. Regenerate snapshots with `pnpm fetch-tokens` when needed.

### Environment variables used by `pnpm fetch-tokens`

- `COINGECKO_API_KEY`: optional, increases CoinGecko rate limits.
- `COINGECKO_BUDGET_PER_RUN`: optional cap for CoinGecko calls per run.
- `DISCORD_WEBHOOK_URL`: optional; when set, failures send a Discord notification containing the error message.
