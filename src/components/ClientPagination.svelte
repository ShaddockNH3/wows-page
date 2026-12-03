<script lang="ts">
import { ChevronLeft, ChevronRight } from "@lucide/svelte";
import PageJump from "./PageJump.svelte";

interface Props {
	totalItems: number;
	itemsPerPage: number;
	currentPage: number;
	onPageChange: (page: number) => void;
}

const { totalItems, itemsPerPage, currentPage, onPageChange }: Props = $props();

const totalPages = $derived(Math.ceil(totalItems / itemsPerPage));

function generatePageNumbers(
	current: number,
	total: number,
): (number | string)[] {
	if (total <= 7) {
		return Array.from({ length: total }, (_, i) => i + 1);
	}

	const delta = 2;
	const left = Math.max(2, current - delta);
	const right = Math.min(total - 1, current + delta);
	const pages: (number | string)[] = [1];

	if (left > 2) pages.push("...");
	for (let i = left; i <= right; i++) pages.push(i);
	if (right < total - 1) pages.push("...");
	if (total > 1) pages.push(total);

	return pages;
}

const pageNumbers = $derived(generatePageNumbers(currentPage, totalPages));

function goToPage(page: number) {
	if (page >= 1 && page <= totalPages && page !== currentPage) {
		onPageChange(page);
	}
}
</script>

{#if totalPages > 1}
	<div class="responsive-pagination">
		<!-- 移动端简化版分页 -->
		<div class="mobile-pagination">
			<button
				type="button"
				class="btn-card page-arrow"
				onclick={() => goToPage(currentPage - 1)}
				disabled={currentPage === 1}
				aria-label="上一页"
			>
				<ChevronLeft size={24} strokeWidth={2} aria-hidden="true" />
			</button>

			<div class="btn-card page-status">
				<PageJump variant="current" {currentPage} lastPage={totalPages} onJump={goToPage} />
				<span class="page-slash">/</span>
				<span class="page-total">{totalPages}</span>
			</div>

			<button
				type="button"
				class="btn-card page-arrow"
				onclick={() => goToPage(currentPage + 1)}
				disabled={currentPage === totalPages}
				aria-label="下一页"
			>
				<ChevronRight size={24} strokeWidth={2} aria-hidden="true" />
			</button>
		</div>

		<!-- 桌面端完整版分页 -->
		<div class="desktop-pagination">
			<button
				type="button"
				class="btn-card page-arrow"
				onclick={() => goToPage(currentPage - 1)}
				disabled={currentPage === 1}
				aria-label="上一页"
			>
				<ChevronLeft size={24} strokeWidth={2} aria-hidden="true" />
			</button>

			{#each pageNumbers as pageItem}
				{#if pageItem === "..."}
					<PageJump variant="ellipsis" {currentPage} lastPage={totalPages} onJump={goToPage} />
				{:else}
					<button
						type="button"
						class={pageItem === currentPage ? "page-num page-num-active" : "btn-card page-num"}
						onclick={() => goToPage(pageItem as number)}
						aria-label={String(pageItem)}
						aria-current={pageItem === currentPage ? "page" : undefined}
					>
						{pageItem}
					</button>
				{/if}
			{/each}

			<button
				type="button"
				class="btn-card page-arrow"
				onclick={() => goToPage(currentPage + 1)}
				disabled={currentPage === totalPages}
				aria-label="下一页"
			>
				<ChevronRight size={24} strokeWidth={2} aria-hidden="true" />
			</button>
		</div>
	</div>
{/if}

<style>
	.responsive-pagination {
		display: flex;
		justify-content: center;
		align-items: center;
		margin-top: 2rem;
		max-width: 100%;
		overflow-x: auto;
		-webkit-overflow-scrolling: touch;
	}

	.mobile-pagination {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0 1rem;
	}

	.desktop-pagination {
		display: none;
		align-items: center;
		gap: 0.75rem;
	}

	@media (min-width: 1024px) {
		.mobile-pagination {
			display: none;
		}
		.desktop-pagination {
			display: flex;
		}
	}

	@media (max-width: 640px) {
		.mobile-pagination {
			padding: 0 0.5rem;
		}
	}

	@media (max-width: 480px) {
		.mobile-pagination {
			padding: 0 0.25rem;
		}
	}

	.page-arrow,
	.page-num {
		width: 2.75rem;
		height: 2.75rem;
		border-radius: var(--radius-large);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.page-arrow {
		color: var(--primary);
	}

	.page-arrow:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.page-num {
		color: var(--text-70);
	}

	.page-num:active:not(.page-num-active) {
		transform: scale(0.85);
	}

	.page-num-active {
		display: flex;
		align-items: center;
		justify-content: center;
		border: 0;
		background: var(--primary);
		color: #fff;
	}

	:global(html.dark) .page-num-active {
		color: rgba(0, 0, 0, 0.75);
	}

	.page-status {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		height: 2.75rem;
		padding: 0 1rem;
		border-radius: var(--radius-large);
	}

	.page-slash {
		font-size: 0.875rem;
		color: var(--text-50);
	}

	.page-total {
		font-size: 1rem;
		font-weight: 700;
		color: var(--text-70);
	}
</style>
