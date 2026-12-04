<template>
    <div class="channel-chart" aria-label="Execution channel distribution">
        <div class="donut-container">
            <svg class="donut-svg" viewBox="0 0 200 200">
                <!-- Background track -->
                <circle
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    stroke="#f1f5f9"
                    stroke-width="24"
                />
                <!-- Slices -->
                <circle
                    v-for="slice in slices"
                    :key="slice.name"
                    class="donut-segment"
                    :class="{
                        'is-active': activeChannel?.name === slice.name,
                        'is-dimmed': activeChannel && activeChannel.name !== slice.name
                    }"
                    cx="100"
                    cy="100"
                    r="70"
                    fill="none"
                    :stroke="slice.color"
                    :stroke-width="activeChannel?.name === slice.name ? 27 : 24"
                    :stroke-dasharray="`${slice.dash} ${circumference}`"
                    :stroke-dashoffset="slice.offset"
                    transform="rotate(-90 100 100)"
                    @mouseenter="activeChannel = slice"
                    @mouseleave="activeChannel = null"
                />
            </svg>

            <!-- Center display -->
            <div class="donut-center" aria-live="polite">
                <span class="center-label">{{ activeChannel ? activeChannel.name : 'Total Runs' }}</span>
                <strong
                    class="center-value"
                    :style="activeChannel ? { color: activeChannel.color } : {}"
                >
                    {{ activeChannel ? (activeChannel.count !== undefined ? activeChannel.count.toLocaleString() : activeChannel.value) : totalCount.toLocaleString() }}
                </strong>
                <span v-if="activeChannel && activeChannel.percentage !== undefined" class="center-sub">
                    {{ activeChannel.percentage }}%
                </span>
            </div>
        </div>

        <ul class="legend">
            <li
                v-for="channel in channels"
                :key="channel.name"
                class="legend-item"
                :class="{
                    'is-active': activeChannel?.name === channel.name,
                    'is-dimmed': activeChannel && activeChannel.name !== channel.name
                }"
                @mouseenter="activeChannel = channel"
                @mouseleave="activeChannel = null"
            >
                <span class="legend-swatch" :class="channel.tone" :style="{ backgroundColor: channel.color }" aria-hidden="true"></span>
                <span class="legend-name">{{ channel.name }}</span>
                <strong class="legend-value">
                    {{ (channel.count !== undefined ? channel.count : channel.value).toLocaleString() }}
                    <span class="legend-percent">({{ getChannelPercent(channel) }}%)</span>
                </strong>
            </li>
        </ul>
        <div class="legend-total">Total <strong>{{ totalCount.toLocaleString() }}</strong></div>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ channels: { type: Array, default: () => [] } })
const activeChannel = ref(null)

const channels = computed(() => props.channels)

const radius = 70
const circumference = 2 * Math.PI * radius

const totalCount = computed(() => {
    return channels.value.reduce((sum, c) => sum + Number(c.count !== undefined ? c.count : (c.value || 0)), 0)
})

function getChannelPercent(channel) {
    if (channel.percentage !== undefined && channel.percentage !== null) {
        return channel.percentage
    }
    if (totalCount.value > 0) {
        const cnt = channel.count !== undefined ? channel.count : channel.value
        return Math.round((Number(cnt || 0) / totalCount.value) * 100)
    }
    return 0
}

const slices = computed(() => {
    const list = channels.value.filter((c) => Number(c.count !== undefined ? c.count : (c.value || 0)) > 0)
    if (!list.length) return []

    const gap = list.length > 1 ? 3 : 0
    let accumulated = 0
    const total = totalCount.value || 1

    return list.map((channel) => {
        const countVal = Number(channel.count !== undefined ? channel.count : (channel.value || 0))
        const valueRatio = total > 0 ? countVal / total : 0
        const segmentLength = valueRatio * circumference
        const dash = Math.max(segmentLength - gap, 0)
        const offset = -accumulated

        accumulated += segmentLength

        return {
            ...channel,
            dash,
            offset,
        }
    })
})
</script>

<style scoped>
.channel-chart {
    width: 100%;
    display: grid;
    justify-items: center;
    gap: 18px;
    margin-top: 12px;
}

.donut-container {
    position: relative;
    width: 100%;
    max-width: 196px;
    aspect-ratio: 1;
    display: grid;
    place-items: center;
}

.donut-svg {
    width: 100%;
    height: 100%;
    overflow: visible;
}

.donut-segment {
    cursor: pointer;
    transition: stroke-width 0.18s ease, opacity 0.18s ease;
}

.donut-segment.is-active {
    opacity: 1;
}

.donut-segment.is-dimmed {
    opacity: 0.35;
}

.donut-center {
    position: absolute;
    inset: 22%;
    border-radius: 50%;
    background: transparent;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    text-align: center;
    padding: 8px;
}

.center-label {
    font-size: 11px;
    font-weight: 650;
    color: #6b7280;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    line-height: 1.2;
}

.center-value {
    font-size: 24px;
    font-weight: 750;
    color: #111827;
    line-height: 1.2;
    margin-top: 2px;
    font-variant-numeric: tabular-nums;
}

.center-sub {
    font-size: 11.5px;
    font-weight: 600;
    color: #4f46e5;
    margin-top: 2px;
}

.legend {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.legend-item {
    display: grid;
    grid-template-columns: 10px 1fr auto;
    align-items: center;
    gap: 10px;
    padding: 6px 10px;
    border-radius: 8px;
    color: #4b5563;
    font-size: 13px;
    cursor: pointer;
    transition: background-color 0.15s ease, opacity 0.15s ease;
}

.legend-item:hover,
.legend-item.is-active {
    background: #f8fafc;
    opacity: 1;
}

.legend-item.is-dimmed {
    opacity: 0.45;
}

.legend-name {
    font-weight: 550;
}

.legend-value {
    color: #111827;
    font-size: 13px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
}

.legend-percent {
    font-size: 12px;
    font-weight: 500;
    color: #6b7280;
    margin-left: 4px;
}

.legend-total {
    width: 100%;
    display: flex;
    justify-content: space-between;
    padding-top: 12px;
    border-top: 1px solid #f1f5f9;
    color: #6b7280;
    font-size: 13px;
}

.legend-total strong {
    color: #111827;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
}

.legend-swatch {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    display: inline-block;
}

@media (max-width: 600px) {
    .donut-container {
        max-width: 160px;
    }
}
</style>
