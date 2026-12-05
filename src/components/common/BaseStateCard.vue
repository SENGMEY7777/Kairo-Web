<template>
	<div class="stats-row" :class="`cols-${columnCount}`" aria-label="Workspace statistics">
		<article
			v-for="stat in stats"
			:key="stat.label"
			class="stat-card"
			:class="{ 'is-clickable': stat.clickable === true, 'is-active': stat.isActive }"
			:tabindex="stat.clickable ? 0 : undefined"
			:title="stat.description || undefined"
			:aria-label="stat.description || stat.label"
			@click="stat.clickable && $emit('select-stat', stat)"
			@keydown.enter="stat.clickable && $emit('select-stat', stat)"
		>
			<div class="stat-top-row">
				<span class="stat-label">{{ stat.label }}</span>
				<div class="stat-icon" :class="stat.tone">
					<component :is="iconMap[stat.icon] || iconMap.bolt" :size="17" :stroke-width="2" />
				</div>
			</div>

			<div class="stat-main-value">
				<strong class="stat-value">{{ stat.value }}</strong>
			</div>

			<div v-if="stat.change || stat.subtitle" class="stat-footer-row">
				<span v-if="stat.change" :class="stat.changeTone || 'neutral'" class="stat-change">{{ stat.change }}</span>
				<span v-if="stat.subtitle" class="stat-subtitle">{{ stat.subtitle }}</span>
			</div>
		</article>
	</div>
</template>

<script setup>
import { computed } from 'vue'
import {
	IconAlertTriangle,
	IconArrowUpRight,
	IconCircleCheck,
	IconUsers,
	IconBolt,
	IconBell,
	IconClock,
} from '@tabler/icons-vue'

const props = defineProps({
	stats: {
		type: Array,
		default: () => [],
	},
})

defineEmits(['select-stat'])

const columnCount = computed(() => {
	if (props.stats.length === 2) return 2
	if (props.stats.length === 3) return 3
	return 4
})

const iconMap = {
	alert: IconAlertTriangle,
	arrow: IconArrowUpRight,
	check: IconCircleCheck,
	users: IconUsers,
	bolt: IconBolt,
	bell: IconBell,
	clock: IconClock,
}
</script>

<style scoped>
.stats-row {
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr));
	gap: 16px;
	margin-top: 20px;
}

.stats-row.cols-3 {
	grid-template-columns: repeat(3, minmax(0, 1fr));
}

.stats-row.cols-2 {
	grid-template-columns: repeat(2, minmax(0, 1fr));
}

.stat-card {
	min-width: 0;
	min-height: 148px;
	padding: 20px;
	border: 1px solid #e5e7eb;
	border-radius: 12px;
	background: #ffffff;
	display: flex;
	flex-direction: column;
	justify-content: flex-start;
	box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
	transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

.stat-card.is-clickable {
	cursor: pointer;
}

.stat-card:hover {
	border-color: #d1d5db;
}

.stat-card.is-clickable:hover {
	border-color: #cbd5e1;
	box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
}

.stat-card:focus-visible {
	outline: 2px solid #4f46e5;
	outline-offset: 2px;
}

.stat-card.is-active {
	border-color: #4f46e5;
	box-shadow: 0 0 0 1px #4f46e5;
	background: #fafbff;
}

.stat-top-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
}

.stat-icon {
	width: 34px;
	height: 34px;
	display: grid;
	place-items: center;
	border-radius: 9px;
	flex-shrink: 0;
}

.stat-label {
	margin: 0;
	color: #6b7280;
	font-size: 14px;
	font-weight: 600;
	line-height: 1.3;
}

.stat-main-value {
	margin-top: 12px;
	margin-bottom: 6px;
}

.stat-value {
	color: #111827;
	font-size: 30px;
	font-weight: 750;
	line-height: 1.1;
	letter-spacing: -0.025em;
	font-variant-numeric: tabular-nums;
}

.stat-footer-row {
	margin-top: auto;
	padding-top: 6px;
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 6px;
	font-size: 12.5px;
	line-height: 1.4;
}

.stat-change {
	font-weight: 600;
}

.stat-subtitle {
	color: #6b7280;
	font-weight: 450;
}

.positive {
	color: #059669;
}

.negative {
	color: #dc2626;
}

.neutral {
	color: #374151;
}

.purple {
	color: #4f46e5;
	background: #eef2ff;
}

.green {
	color: #059669;
	background: #ecfdf5;
}

.blue {
	color: #2563eb;
	background: #eff6ff;
}

.red {
	color: #dc2626;
	background: #fef2f2;
}

@media (max-width: 1024px) {
	.stats-row,
	.stats-row.cols-3 {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
}

@media (max-width: 600px) {
	.stats-row,
	.stats-row.cols-3,
	.stats-row.cols-2 {
		grid-template-columns: 1fr;
	}
}
</style>
