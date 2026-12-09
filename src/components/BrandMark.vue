<script setup>
    // Logo "EP" en glifo maya: la E son tres barras y la P un tallo con un punto.
    defineProps({ size: { type: Number, default: 32 } });
</script>

<template>
    <svg class="brand-mark" :width="size" :height="size" viewBox="16 16 480 480" role="img" aria-label="Edgar Pech">
        <rect class="tile" x="16" y="16" width="480" height="480" rx="132" />
        <g class="bars">
            <rect x="85.18" y="137" width="170" height="50" rx="25" />
            <rect x="85.18" y="231" width="170" height="50" rx="25" />
            <rect x="85.18" y="325" width="170" height="50" rx="25" />
        </g>
        <path class="dot" d="M310.18 152.51A72 72 0 1 1 310.18 265.49Z" />
        <rect class="bars" x="285.18" y="137" width="50" height="238" rx="25" />
    </svg>
</template>

<style scoped>
    .brand-mark {
        display: block;
        flex-shrink: 0;
    }

    .tile {
        fill: var(--bg-base);
        stroke: var(--border-soft);
        stroke-width: 6;
    }

    .bars {
        fill: var(--text-primary);
    }

    .dot {
        fill: var(--accent);
    }
</style>
