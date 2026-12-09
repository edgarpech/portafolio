<script setup>
    import { ref, onMounted, onUnmounted } from 'vue';
    import { gsap } from 'gsap';
    import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
    import { ArrowRight, Code2, Wrench, Layers } from 'lucide-vue-next';
    import { RouterLink } from 'vue-router';
    import { signatureViewBox, signatureGlyphs } from '../assets/signature.js';

    gsap.registerPlugin(ScrambleTextPlugin);

    const blurbs = [
        "Desarrollo web Backend y Frontend.",
        "Sistemas administrativos, APIs y sitios a medida.",
        "Código mantenible, pensado para crecer.",
    ];

    const highlights = [
        { icon: Code2, title: 'Backend', text: 'PHP (Laravel, Yii), MySQL' },
        { icon: Layers, title: 'Frontend', text: 'Vue.js, Tailwind, Bootstrap' },
        { icon: Wrench, title: 'Herramientas', text: 'Git, Jira, DigitalOcean' },
    ];

    const stats = [
        { value: '+3', label: 'años de experiencia' },
        { value: '20+', label: 'tecnologías' },
        { value: 'Full Stack', label: 'de la base de datos a la UI' },
    ];

    const root = ref(null);
    const tagline = ref(null);
    let ctx = null;
    let intervalId = null;

    onMounted(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        ctx = gsap.context(() => {
            // La firma se escribe letra por letra: primero el trazo y, detrás, la tinta (relleno).
            // Cada letra tarda según su largo, como al escribir a mano.
            const glyphs = gsap.utils.toArray('.glyph');
            const lengths = glyphs.map((g) => g.getTotalLength());
            const longest = Math.max(...lengths);
            const tl = gsap.timeline({ delay: 0.3 });
            let at = 0;

            glyphs.forEach((g, i) => {
                const len = lengths[i];
                const dur = 0.3 + (len / longest) * 0.6;
                if (signatureGlyphs[i].ch === 'P') at += 0.2; // pausa entre nombre y apellido
                // hueco 2× el largo + offset extra: getTotalLength() mide un poco menos de lo que
                // el navegador dibuja y, sin margen, asomaba la punta del trazo como un punto.
                gsap.set(g, { strokeDasharray: `${len + 2} ${len * 2}`, strokeDashoffset: len + 2, fillOpacity: 0, visibility: 'hidden' });
                tl.set(g, { visibility: 'visible' }, at)
                  .to(g, { strokeDashoffset: 0, duration: dur, ease: 'power1.inOut' }, at)
                  .to(g, { fillOpacity: 1, duration: 0.35, ease: 'power1.out' }, at + dur * 0.7);
                at += dur * 0.55;
            });
            tl.set(glyphs, { clearProps: 'strokeDasharray,strokeDashoffset,fillOpacity,visibility' });
        }, root.value);

        // Frase rotativa con efecto scramble
        let cur = 0;
        intervalId = setInterval(() => {
            cur = (cur + 1) % blurbs.length;
            const el = tagline.value;
            gsap.to(el, {
                scrambleText: { text: blurbs[cur], chars: 'lowerCase', revealDelay: 0.2, tweenLength: false },
                ease: 'power2.inOut',
                overwrite: 'auto',
                duration: 2.2,
                onStart: () => el.classList.add('is-scrambling'),
                onComplete: () => el.classList.remove('is-scrambling'),
            });
        }, 6000);
    });

    onUnmounted(() => {
        if (intervalId) clearInterval(intervalId);
        if (tagline.value) gsap.killTweensOf(tagline.value);
        ctx?.revert();
    });
</script>

<template>
    <div class="page-content" ref="root">
        <section class="hero">
            <div class="hero-container">
                <span class="eyebrow reveal" style="--d: 0ms">Portafolio · 2026</span>

                <h1 class="signature reveal" style="--d: 60ms">
                    <span class="sr-only">Edgar Pech — Desarrollador Full Stack</span>
                    <svg :viewBox="signatureViewBox" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <path v-for="(g, i) in signatureGlyphs" :key="i" class="glyph" :d="g.d" />
                    </svg>
                </h1>

                <!-- Todas las frases ocupan la misma celda: el alto queda fijo en el de la más larga -->
                <p class="tagline">
                    <span v-for="b in blurbs" :key="b" class="tagline-sizer" aria-hidden="true">{{ b }}</span>
                    <span ref="tagline" class="tagline-text">{{ blurbs[0] }}</span>
                </p>

                <div class="hero-actions reveal" style="--d: 160ms">
                    <RouterLink to="/proyectos" class="btn-primary">
                        Ver proyectos
                        <ArrowRight :size="16" :stroke-width="2" />
                    </RouterLink>
                    <RouterLink to="/contacto" class="btn-ghost">
                        Contáctame
                    </RouterLink>
                </div>

                <ul class="highlights reveal" style="--d: 240ms">
                    <li v-for="item in highlights" :key="item.title" class="highlight">
                        <span class="highlight-icon">
                            <component :is="item.icon" :size="20" :stroke-width="1.75" />
                        </span>
                        <div>
                            <h2>{{ item.title }}</h2>
                            <p>{{ item.text }}</p>
                        </div>
                    </li>
                </ul>

                <dl class="stats reveal" style="--d: 320ms">
                    <div v-for="stat in stats" :key="stat.label" class="stat">
                        <dt class="stat-label">{{ stat.label }}</dt>
                        <dd class="stat-value">{{ stat.value }}</dd>
                    </div>
                </dl>
            </div>
        </section>
    </div>
</template>

<style scoped>
    @keyframes revealUp {
        from { opacity: 0; transform: translate3d(0, 16px, 0); }
        to { opacity: 1; transform: translate3d(0, 0, 0); }
    }

    .reveal {
        opacity: 0;
        animation: revealUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        animation-delay: var(--d, 0ms);
    }

    .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
    }

    .hero {
        flex: 1;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding: 4rem 1rem 4.5rem; /* en móvil deja libre la zona del botón flotante */
    }

    .hero-container {
        width: 100%;
        max-width: 56rem;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 1rem;
    }

    /* ---------- Firma ---------- */
    .signature {
        width: 100%;
        max-width: 28rem;
        margin: 0.25rem 0;
        font-size: inherit;
    }

    .signature svg {
        width: 100%;
        height: auto;
        display: block;
        overflow: visible;
    }

    /* El trazo engrosa un poco la fuente monolineal para que tenga presencia */
    .glyph {
        fill: var(--text-primary);
        stroke: var(--text-primary);
        stroke-width: 1.1;
        stroke-linecap: butt; /* evita puntos sueltos mientras el trazo aún no empieza */
        stroke-linejoin: round;
    }

    @media (prefers-reduced-motion: reduce) {
        .reveal { animation: none; opacity: 1; }
    }

    /* ---------- Texto ---------- */
    .tagline {
        font-family: var(--font-mono);
        font-size: 0.875rem;
        color: var(--text-secondary);
        max-width: 32rem;
        width: 100%;
        line-height: 1.6;
        margin: 0;
        overflow-wrap: anywhere;
        padding: 0 0.25rem;
        display: grid;
        align-items: center;
    }

    .tagline {
        position: relative;
    }

    /* Las frases invisibles fijan el alto (el de la más larga) */
    .tagline-sizer {
        grid-area: 1 / 1;
        visibility: hidden;
    }

    /* La frase visible flota encima: aunque el scramble ocupe otra línea, no empuja el layout */
    .tagline-text {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0 0.25rem;
    }

    .tagline-text.is-scrambling {
        word-break: break-all;
    }

    .hero-actions {
        display: flex;
        gap: 0.625rem;
        flex-wrap: wrap;
        justify-content: center;
    }

    .hero-actions :deep(.btn-primary),
    .hero-actions :deep(.btn-ghost) {
        min-width: 9.5rem;
        padding: 0.7rem 1.25rem;
        font-size: 0.8125rem;
    }

    /* ---------- Highlights ---------- */
    .highlights {
        list-style: none;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.625rem;
        width: 100%;
        max-width: 46rem;
        margin: 1rem 0 0;
    }

    .highlight {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.625rem;
        padding: 1rem 0.75rem;
        background: rgb(var(--surface-rgb) / 0.7);
        border: 1px solid var(--border-subtle);
        border-radius: 0.875rem;
        text-align: center;
        transition: border-color 0.25s ease;
    }

    .highlight:hover {
        border-color: var(--border-soft);
    }

    .highlight > div {
        min-width: 0;
    }

    .highlight-icon {
        width: 2.25rem;
        height: 2.25rem;
        border-radius: 0.625rem;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--accent);
        background: var(--accent-soft);
        flex-shrink: 0;
    }

    .highlight h2 {
        color: var(--text-primary);
        font-weight: 600;
        font-size: 0.8125rem;
        margin: 0;
    }

    .highlight p {
        color: var(--text-secondary);
        font-size: 0.6875rem;
        margin: 0;
        font-family: var(--font-mono);
    }

    /* ---------- Stats ---------- */
    .stats {
        display: flex;
        gap: 1rem;
        margin: 0.75rem 0 0;
        padding-top: 1.25rem;
        border-top: 1px solid var(--border-subtle);
        width: 100%;
        max-width: 42rem;
        justify-content: space-around;
    }

    .stat {
        display: flex;
        flex-direction: column-reverse;
        align-items: center;
        gap: 0.125rem;
        flex: 1;
    }

    .stat-value {
        margin: 0;
        font-weight: 600;
        font-size: 1rem;
        color: var(--text-primary);
        letter-spacing: -0.01em;
    }

    .stat-label {
        font-size: 0.625rem;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.05em;
        text-align: center;
    }

    @media (min-width: 640px) {
        .hero {
            padding: 5rem 1.5rem 2.5rem;
        }

        .hero-container {
            gap: 1.25rem;
        }

        .signature {
            max-width: 30rem;
        }

        .tagline {
            font-size: 1.0625rem;
        }

        .highlight {
            flex-direction: row;
            text-align: left;
            padding: 1rem 1.25rem;
            gap: 0.875rem;
        }

        .highlight-icon {
            width: 2.5rem;
            height: 2.5rem;
        }

        .highlight h2 {
            font-size: 0.9375rem;
        }

        .highlight p {
            font-size: 0.75rem;
        }

        .stat-value {
            font-size: 1.5rem;
        }

        .stat-label {
            font-size: 0.75rem;
        }
    }

    /* Pantallas de escritorio bajas: compactar para evitar scroll */
    @media (min-width: 640px) and (max-height: 820px) {
        .hero { padding-top: 4.5rem; padding-bottom: 1.5rem; }
        .hero-container { gap: 0.9rem; }
        .signature { max-width: 26rem; }
        .highlights { margin-top: 0.4rem; }
        .highlight { padding: 0.8rem 1.1rem; }
        .stats { margin-top: 0.25rem; padding-top: 0.9rem; }
    }
</style>
