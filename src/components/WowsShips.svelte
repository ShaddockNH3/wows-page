<script lang="ts">
import ClientPagination from "./ClientPagination.svelte";

interface Ship {
	shipId: number;
	name: string;
	tier: number;
	type: string;
	typeLabel: string;
	nationLabel: string;
	premium: boolean;
	image: string | null;
	battles: number;
	winrate: number;
	avgDamage: number;
	pr: number | null;
	prLabel: string;
}

interface Props {
	ships: Ship[];
	perPage?: number;
}

const { ships, perPage = 12 }: Props = $props();

const SORTS = [
	{ key: "battles", label: "场次" },
	{ key: "winrate", label: "胜率" },
	{ key: "avgDamage", label: "场均伤害" },
	{ key: "pr", label: "PR" },
] as const;

type SortKey = (typeof SORTS)[number]["key"];

/** 按某个字段归组，多的排前面 */
const groupBy = (pick: (s: Ship) => string) => {
	const map = new Map<string, number>();
	for (const s of ships) {
		const k = pick(s);
		map.set(k, (map.get(k) ?? 0) + 1);
	}
	return [...map.entries()].sort(
		(a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
	);
};

const types = $derived(groupBy((s) => s.typeLabel));
const nations = $derived(groupBy((s) => s.nationLabel));
const tiers = $derived(
	[...new Set(ships.map((s) => s.tier))].sort((a, b) => a - b),
);

let type = $state("全部");
let nation = $state("全部");
let tier = $state<number | "全部">("全部");
let sort = $state<SortKey>("battles");
let page = $state(1);

const list = $derived(
	ships
		.filter(
			(s) =>
				(type === "全部" || s.typeLabel === type) &&
				(nation === "全部" || s.nationLabel === nation) &&
				(tier === "全部" || s.tier === tier),
		)
		.slice()
		.sort((a, b) => Number(b[sort] ?? 0) - Number(a[sort] ?? 0)),
);

const totalPages = $derived(Math.max(1, Math.ceil(list.length / perPage)));
const view = $derived(list.slice((page - 1) * perPage, page * perPage));

const frows = $derived([
	{
		key: "type",
		label: "舰种",
		items: [["全部", ships.length] as [string, number], ...types],
	},
	{ key: "nation", label: "国家", items: [["全部"] as [string], ...nations] },
	{
		key: "tier",
		label: "等级",
		items: [["全部"] as [string], ...tiers.map((t) => [`T${t}`] as [string])],
	},
	{
		key: "sort",
		label: "排序",
		items: SORTS.map((s) => [s.label] as [string]),
	},
]);

const fvalues = $derived<Record<string, string>>({
	type,
	nation,
	tier: tier === "全部" ? "全部" : `T${tier}`,
	sort: SORTS.find((s) => s.key === sort)?.label ?? SORTS[0].label,
});

function pickFilter(key: string, v: string) {
	if (key === "type") type = v;
	else if (key === "nation") nation = v;
	else if (key === "tier") tier = v === "全部" ? "全部" : Number(v.slice(1));
	else sort = (SORTS.find((s) => s.label === v)?.key ?? "battles") as SortKey;
	page = 1;
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const num = (v: number) => v.toLocaleString("en-US");
</script>

<div class="wsp-section">
	<div class="wsp-filters">
		{#each frows as row (row.key)}
			{#if row.items.length > 1}
				<div class="wsp-row">
					<span class="wsp-row-label">{row.label}</span>
					<div class="wsp-chips">
						{#each row.items as [label, count] (label)}
							<button
								type="button"
								class="wsp-chip"
								data-on={label === fvalues[row.key]}
								onclick={() => pickFilter(row.key, label)}
							>
								{label}
								{#if count !== undefined}
									<span class="wsp-chip-count">({count})</span>
								{/if}
							</button>
						{/each}
					</div>
				</div>
			{/if}
		{/each}
	</div>
	<p class="wsp-count">共 {list.length} 艘</p>
</div>

{#if view.length > 0}
	<div class="wsp-grid">
		{#each view as s (s.shipId)}
			<div class="wsp-card">
				<div class="wsp-media">
					{#if s.image}
						<img
							src={s.image}
							alt={s.name}
							loading="lazy"
							decoding="async"
							referrerpolicy="no-referrer"
						/>
					{:else}
						<span class="wsp-noimg">{s.name}</span>
					{/if}
					<span class="wsp-tier">T{s.tier}</span>
					<span class="wsp-type">{s.typeLabel}</span>
				</div>
				<div class="wsp-body">
					<div class="wsp-title">
						<span class="wsp-name">{s.name}</span>
						{#if s.pr !== null}
							<span class="wsp-pr" title={`PR ${s.pr} · ${s.prLabel}`}>
								{s.pr}
							</span>
						{/if}
					</div>
					<div class="wsp-sub">
						{s.nationLabel}{s.premium ? " · 金币" : ""}
					</div>
					<div class="wsp-stats">
						<span>
							<b>{num(s.battles)}</b>
							场次
						</span>
						<span>
							<b>{pct(s.winrate)}</b>
							胜率
						</span>
						<span>
							<b>{num(s.avgDamage)}</b>
							场均
						</span>
					</div>
				</div>
			</div>
		{/each}
	</div>

	{#if totalPages > 1}
		<ClientPagination
			totalItems={list.length}
			itemsPerPage={perPage}
			currentPage={page}
			onPageChange={(p) => (page = p)}
		/>
	{/if}
{:else}
	<p class="wsp-empty">没有符合条件的舰船。</p>
{/if}

<style>
	.wsp-section {
		margin: 1rem 0;
	}

	.wsp-filters {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin-bottom: 1rem;
	}

	.wsp-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.wsp-row-label {
		width: 2.5rem;
		flex-shrink: 0;
		font-size: 0.75rem;
		color: var(--content-meta);
	}

	.wsp-chips {
		min-width: 0;
		flex: 1;
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
	}

	.wsp-chip {
		padding: 0.25rem 0.75rem;
		border: 0;
		border-radius: 999px;
		font: inherit;
		font-size: 0.75rem;
		font-weight: 500;
		line-height: 1.4;
		cursor: pointer;
		color: var(--btn-content);
		background: var(--btn-regular-bg);
		transition:
			background-color 0.2s,
			color 0.2s,
			box-shadow 0.2s;
	}

	.wsp-chip:hover {
		background: var(--btn-regular-bg-hover);
	}

	.wsp-chip[data-on="true"] {
		background: var(--primary);
		color: #fff;
		box-shadow:
			0 4px 6px -1px rgb(0 0 0 / 0.1),
			0 2px 4px -2px rgb(0 0 0 / 0.1);
	}

	.wsp-chip-count {
		margin-left: 0.25rem;
	}

	.wsp-count {
		margin: 0;
		font-size: 0.75rem;
		color: var(--text-50);
		font-variant-numeric: tabular-nums;
	}

	.wsp-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(172px, 100%), 1fr));
		gap: 1rem;
	}

	.wsp-card {
		overflow: hidden;
		border-radius: var(--radius-large);
		border: 1px solid var(--line-divider);
		background: var(--card-bg);
		transition:
			transform 0.2s,
			box-shadow 0.2s;
	}

	.wsp-card:hover {
		transform: translateY(-2px);
		box-shadow:
			0 4px 6px -1px rgb(0 0 0 / 0.1),
			0 2px 4px -2px rgb(0 0 0 / 0.1);
	}

	.wsp-media {
		position: relative;
		aspect-ratio: 16 / 9;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.5rem 0.5rem 0.25rem;
	}

	.wsp-media img {
		max-width: 100%;
		max-height: 100%;
		object-fit: contain;
	}

	.wsp-noimg {
		font-size: 0.75rem;
		color: var(--text-50);
	}

	.wsp-tier,
	.wsp-type {
		position: absolute;
		top: 0.375rem;
		border-radius: 0.375rem;
		border: 1px solid var(--line-divider);
		background: color-mix(in oklch, var(--card-bg) 85%, transparent);
		padding: 0.125rem 0.375rem;
		font-size: 0.64rem;
		font-weight: 700;
		line-height: 1.25;
		backdrop-filter: blur(4px);
	}

	.wsp-tier {
		left: 0.375rem;
		color: var(--primary);
	}

	.wsp-type {
		right: 0.375rem;
		color: var(--text-50);
	}

	.wsp-body {
		padding: 0.5rem 0.75rem 0.75rem;
	}

	.wsp-title {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}

	.wsp-name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--text-90);
	}

	.wsp-pr {
		margin-left: auto;
		flex-shrink: 0;
		border-radius: 0.375rem;
		background: color-mix(in oklch, var(--primary) 12%, transparent);
		padding: 0.125rem 0.375rem;
		font-size: 0.66rem;
		font-weight: 700;
		line-height: 1.25;
		color: var(--primary);
		font-variant-numeric: tabular-nums;
	}

	.wsp-sub {
		margin-top: 0.125rem;
		font-size: 0.68rem;
		color: var(--text-50);
	}

	.wsp-stats {
		margin-top: 0.5rem;
		display: flex;
		justify-content: space-between;
		gap: 0.25rem;
		border-top: 1px solid var(--line-divider);
		padding-top: 0.5rem;
		font-size: 0.64rem;
		color: var(--text-50);
	}

	.wsp-stats span {
		min-width: 0;
		display: flex;
		flex-direction: column;
	}

	.wsp-stats b {
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-90);
		font-variant-numeric: tabular-nums;
	}

	.wsp-empty {
		padding: 2.5rem 0;
		text-align: center;
		font-size: 0.875rem;
		color: var(--text-50);
	}
</style>
