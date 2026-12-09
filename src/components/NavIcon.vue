<script setup>
    // Set de íconos propio para la navegación: misma retícula (24px),
    // mismo grosor y esquinas redondeadas. Con `active` se rellenan en tono suave.
    defineProps({
        name: { type: String, required: true },
        size: { type: Number, default: 20 },
        active: { type: Boolean, default: false },
    });
</script>

<template>
    <svg class="nav-svg" :class="{ 'is-active': active }" :width="size" :height="size" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <!-- Inicio: casa con puerta -->
        <template v-if="name === 'home'">
            <path class="fill" d="M4.5 10.2 12 4.2l7.5 6V19a1.2 1.2 0 0 1-1.2 1.2H5.7A1.2 1.2 0 0 1 4.5 19z" />
            <path d="M4.5 10.2 12 4.2l7.5 6V19a1.2 1.2 0 0 1-1.2 1.2H5.7A1.2 1.2 0 0 1 4.5 19z" />
            <path d="M9.8 20.2v-4.4a2.2 2.2 0 0 1 4.4 0v4.4" />
        </template>

        <!-- Sobre mí: retrato -->
        <template v-else-if="name === 'about'">
            <circle class="fill" cx="12" cy="8.2" r="3.7" />
            <circle cx="12" cy="8.2" r="3.7" />
            <path d="M4.8 20.2c.9-3.7 3.7-5.6 7.2-5.6s6.3 1.9 7.2 5.6" />
        </template>

        <!-- Proyectos: piezas de un tablero (tres cuadros y un círculo) -->
        <template v-else-if="name === 'projects'">
            <rect class="fill" x="4" y="4" width="6.8" height="6.8" rx="1.8" />
            <rect x="4" y="4" width="6.8" height="6.8" rx="1.8" />
            <rect x="13.2" y="4" width="6.8" height="6.8" rx="1.8" />
            <rect x="4" y="13.2" width="6.8" height="6.8" rx="1.8" />
            <circle class="fill" cx="16.6" cy="16.6" r="3.4" />
            <circle cx="16.6" cy="16.6" r="3.4" />
        </template>

        <!-- Contacto: burbuja de conversación -->
        <template v-else-if="name === 'contact'">
            <path class="fill" d="M12 4.2c4.4 0 8 3.1 8 7s-3.6 7-8 7c-1 0-2-.2-2.9-.5L5 19.6l1-3.6C4.8 14.7 4 13 4 11.2c0-3.9 3.6-7 8-7z" />
            <path d="M12 4.2c4.4 0 8 3.1 8 7s-3.6 7-8 7c-1 0-2-.2-2.9-.5L5 19.6l1-3.6C4.8 14.7 4 13 4 11.2c0-3.9 3.6-7 8-7z" />
            <path d="M8.6 11.2h.01M12 11.2h.01M15.4 11.2h.01" stroke-width="2.4" />
        </template>
    </svg>
</template>

<style scoped>
    .nav-svg {
        display: block;
        flex-shrink: 0;
    }

    .fill {
        fill: currentColor;
        stroke: none;
        opacity: 0;
        transition: opacity 0.25s ease;
    }

    .is-active .fill {
        opacity: 0.2;
    }
</style>
