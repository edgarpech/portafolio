<template>
    <div class="backdrop" aria-hidden="true"></div>
</template>

<style scoped>
    /* Fondo estático: un brillo cálido muy tenue + grano de papel.
       Sin blobs animados ni blur → cero coste de GPU en scroll. */
    .backdrop {
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background:
            radial-gradient(60rem 40rem at 15% -10%, rgb(var(--accent-rgb) / 0.07), transparent 70%),
            radial-gradient(50rem 40rem at 110% 110%, rgba(242, 238, 232, 0.035), transparent 70%),
            var(--bg-base);
    }

    .backdrop::after {
        content: '';
        position: absolute;
        inset: 0;
        opacity: 0.035;
        background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    }
</style>
