<script lang="ts">
import { Ellipsis } from "@lucide/svelte";

interface Props {
	variant: "ellipsis" | "current";
	currentPage: number;
	lastPage: number;
	onJump: (page: number) => void;
}

const { variant, currentPage, lastPage, onJump }: Props = $props();

let isOpen = $state(false);
let value = $state("");
let inputEl: HTMLInputElement | undefined = $state();

// 输入框宽度按最大页码的位数写死，避免展开/收起时卡片宽度跳动
const digits = $derived(String(lastPage).length);
const label = "跳转到指定页";

$effect(() => {
	if (isOpen) {
		inputEl?.focus();
		inputEl?.select();
	}
});

function open() {
	value = "";
	isOpen = true;
}

function close() {
	isOpen = false;
	value = "";
}

function submit() {
	const parsed = Number.parseInt(value, 10);
	close();
	if (Number.isNaN(parsed)) return;

	const target = Math.min(Math.max(parsed, 1), lastPage);
	if (target !== currentPage) onJump(target);
}

function onInput(event: Event) {
	const el = event.currentTarget as HTMLInputElement;
	const cleaned = el.value.replace(/\D/g, "").slice(0, digits);
	el.value = cleaned;
	value = cleaned;
}

function onKeydown(event: KeyboardEvent) {
	if (event.key === "Enter") {
		event.preventDefault();
		submit();
	} else if (event.key === "Escape") {
		event.preventDefault();
		close();
	}
}
</script>

{#if variant === "ellipsis"}
	{#if isOpen}
		<div class="btn-card jump-box">
			<input
				bind:this={inputEl}
				{value}
				type="text"
				inputmode="numeric"
				maxlength={digits}
				aria-label={label}
				class="focus-ring-inset jump-input"
				oninput={onInput}
				onkeydown={onKeydown}
				onblur={close}
			/>
		</div>
	{:else}
		<button
			type="button"
			aria-label={label}
			title={label}
			class="jump-ellipsis"
			onclick={open}
		>
			<Ellipsis size={20} strokeWidth={2} aria-hidden="true" />
		</button>
	{/if}
{:else if isOpen}
	<input
		bind:this={inputEl}
		{value}
		type="text"
		inputmode="numeric"
		maxlength={digits}
		aria-label={label}
		class="jump-current-input"
		style={`width: ${digits + 0.5}ch`}
		oninput={onInput}
		onkeydown={onKeydown}
		onblur={close}
	/>
{:else}
	<button
		type="button"
		aria-label={label}
		title={label}
		class="jump-current-btn"
		style={`width: ${digits + 0.5}ch`}
		onclick={open}
	>
		{currentPage}
	</button>
{/if}

<style>
	.jump-box {
		width: 2.75rem;
		height: 2.75rem;
		border-radius: var(--radius-large);
	}

	.jump-input {
		width: 100%;
		height: 100%;
		border: 0;
		border-radius: var(--radius-large);
		background: transparent;
		text-align: center;
		font: inherit;
		font-weight: 700;
		color: var(--primary);
	}

	.jump-ellipsis {
		width: 2.75rem;
		height: 2.75rem;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 0;
		border-radius: var(--radius-large);
		background: transparent;
		cursor: pointer;
		color: var(--text-70);
		transition: color 0.15s;
	}

	.jump-ellipsis:hover {
		color: var(--primary);
	}

	.jump-current-input {
		height: 1.75rem;
		padding: 0;
		border: 0;
		border-bottom: 2px solid var(--primary);
		background: transparent;
		text-align: center;
		font-size: 1rem;
		font-weight: 700;
		color: var(--primary);
		outline: none;
	}

	.jump-current-btn {
		height: 2.75rem;
		padding: 0;
		border: 0;
		background: transparent;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		font-size: 1rem;
		font-weight: 700;
		color: var(--primary);
	}
</style>
