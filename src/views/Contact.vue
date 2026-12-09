<script setup>
    import { ref, reactive, nextTick, onMounted, onUnmounted } from 'vue';
    import { gsap } from 'gsap';
    import { MapPin, Mail, Phone, Github, Linkedin, Twitter, Instagram, AlertTriangle, RotateCcw } from 'lucide-vue-next';

    const form = reactive({ firstName: '', lastName: '', email: '', message: '' });
    const status = ref('idle'); // idle | sending | sent | error
    const errorMsg = ref('');
    const btnLabel = ref('Enviar mensaje');

    // Refs de la animación "carta al buzón"
    const wrapperRef = ref(null);
    const btnRef = ref(null);
    const inboxRef = ref(null);
    const flapRef = ref(null);
    const badgeRef = ref(null);
    const planeRef = ref(null);
    const trailRef = ref(null);
    const trailMaskRef = ref(null);

    const PAPER = '#f2eee8';
    const SHADES = ['#cfc7bb', '#a99f92', PAPER, '#ddd6cb']; // ala inferior, quilla, ala superior, pliegue
    const FLAP_OPEN = -1.5;   // y del vértice de la solapa abierta (sobresale del sobre)
    const FLAP_CLOSED = 14.5; // y del vértice de la solapa cerrada (la "V" del ícono de correo)

    const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

    let ctx = null;
    let pendingUnfold = false;
    onMounted(() => { ctx = gsap.context(() => {}, wrapperRef.value); });
    onUnmounted(() => ctx?.revert());

    /* ---------- Validación y envío ---------- */
    const FORMSPREE_ERRORS = {
        "Can't send an empty form": 'El formulario no puede estar vacío.',
        'Please include an email address': 'Por favor incluye un correo válido.',
        'This field is required': 'Este campo es obligatorio.',
        'Please include a valid email address': 'Por favor incluye un correo válido.',
    };

    const translateError = (msg) => {
        if (!msg) return 'Error al enviar. Intenta de nuevo.';
        for (const [en, es] of Object.entries(FORMSPREE_ERRORS)) {
            if (msg.includes(en)) return es;
        }
        return 'Error al enviar. Intenta de nuevo.';
    };

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const validate = () => {
        if (!form.firstName.trim() || !form.email.trim() || !form.message.trim()) {
            return 'Completa tu nombre, correo y mensaje.';
        }
        if (!EMAIL_RE.test(form.email.trim())) return 'Por favor incluye un correo válido.';
        return '';
    };

    const send = async () => {
        try {
            const data = new FormData();
            data.append('firstName', form.firstName);
            data.append('lastName', form.lastName);
            data.append('email', form.email);
            data.append('message', form.message);
            const res = await fetch('https://formspree.io/f/mkgzjeoy', {
                method: 'POST',
                headers: { 'Accept': 'application/json' },
                body: data,
            });
            if (res.ok) return { ok: true };
            const json = await res.json().catch(() => ({}));
            return { ok: false, error: translateError(json.error) };
        } catch {
            return { ok: false, error: 'Sin conexión. Intenta de nuevo.' };
        }
    };

    /* ---------- Avión de papel ---------- */
    // 4 triángulos que pasan de hoja cuadrada → pliegue → avión (nariz a la derecha)
    const shapesFor = (h) => [
        [[-h, -h, h, -h, 0, 0], [h, -h, h, h, 0, 0], [h, h, -h, h, 0, 0], [-h, h, -h, -h, 0, 0]],
        [[-h * 0.9, -h * 0.75, h * 0.3, -h * 0.3, 0, 0], [h * 0.3, -h * 0.3, h, 0, 0, 0], [h, 0, h * 0.3, h * 0.3, 0, 0], [h * 0.3, h * 0.3, -h * 0.9, h * 0.75, 0, 0]],
        [[-16, 9, 18, 0, -6, 0], [-6, 0, 18, 0, -9, 6], [-16, -11, 18, 0, -6, 0], [-16, -11, -6, 0, -11, -2]].map((t) => t.map((v) => v * 1.3)),
    ];

    // Posición del centro de un elemento relativa a la tarjeta del formulario
    const rel = (el) => {
        const r = el.getBoundingClientRect();
        const w = wrapperRef.value.getBoundingClientRect();
        return { x: r.left - w.left + r.width / 2, y: r.top - w.top + r.height / 2 };
    };

    // Ruta de vuelo: despega, hace un rizo y entra al sobre desde abajo a la izquierda
    const flightPath = (S, E) => {
        const dx = E.x - S.x;
        const h = Math.abs(E.y - S.y);
        const L0 = { x: S.x + dx * 0.55, y: S.y - h * 0.45 };
        const P5 = { x: L0.x + 25, y: L0.y - 10 };
        const f = (p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        return `M ${f(S)}`
            + ` C ${f({ x: S.x + dx * 0.35 + 20, y: S.y + 30 })} ${f({ x: S.x + dx * 0.62 + 30, y: S.y - h * 0.2 })} ${f(L0)}`
            + ` C ${f({ x: L0.x - 8, y: L0.y - 50 })} ${f({ x: L0.x - 75, y: L0.y - 55 })} ${f({ x: L0.x - 70, y: L0.y - 10 })}`
            + ` C ${f({ x: L0.x - 65, y: L0.y + 30 })} ${f({ x: L0.x - 10, y: L0.y + 25 })} ${f(P5)}`
            + ` C ${f({ x: P5.x + 35, y: P5.y - 35 })} ${f({ x: E.x - 60, y: E.y + 40 })} ${f(E)}`;
    };

    const setFlap = (apex) => {
        flapRef.value?.setAttribute('points', `3.5,7.5 15,${apex.toFixed(2)} 26.5,7.5`);
    };

    const flyPlane = () => new Promise((resolve) => {
        ctx.add(() => {
            const btn = btnRef.value;
            const btnText = btn.querySelector('.btn-text');
            const plane = planeRef.value;
            const pieces = [...plane.querySelectorAll('polygon')];
            const trail = trailRef.value;
            const mask = trailMaskRef.value;
            const side = btn.offsetHeight;
            const shapes = shapesFor(side / 2);
            const st = { k: 0, p: 0, scale: 1, opacity: 0, flap: FLAP_CLOSED };
            let S = { x: 0, y: 0 };
            let L = 1;

            const render = () => {
                // forma: interpolación hoja → pliegue → avión
                const seg = st.k < 1 ? 0 : 1;
                const t = st.k - seg;
                pieces.forEach((poly, i) => {
                    const a = shapes[seg][i];
                    const b = shapes[seg + 1][i];
                    poly.setAttribute('points', a.map((v, j) => (v + (b[j] - v) * t).toFixed(2)).join(' '));
                    poly.setAttribute('fill', gsap.utils.interpolate(PAPER, SHADES[i], st.k / 2));
                });
                // posición y orientación sobre la ruta
                let x = S.x, y = S.y, angle = 0;
                if (st.p > 0) {
                    const l = st.p * L;
                    const pt = trail.getPointAtLength(l);
                    const ahead = trail.getPointAtLength(Math.min(l + 1, L));
                    const back = trail.getPointAtLength(Math.max(l - 1, 0));
                    x = pt.x; y = pt.y;
                    angle = Math.atan2(ahead.y - back.y, ahead.x - back.x) * 180 / Math.PI * Math.min(1, st.p / 0.06);
                }
                const s = st.scale * (1 - 0.35 * st.p);
                plane.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${s.toFixed(3)})`);
                plane.style.opacity = st.opacity;
                mask.style.strokeDashoffset = `${L * (1 - st.p)}`;
                setFlap(st.flap);
            };

            const tl = gsap.timeline({ onUpdate: render, onComplete: resolve });
            tl.to(btnText, { autoAlpha: 0, duration: 0.15 })
              // 1) el botón se encoge a un cuadrado de papel
              .to(btn, { width: side, minWidth: 0, backgroundColor: PAPER, borderColor: PAPER, borderRadius: 4, duration: 0.35, ease: 'power3.inOut' }, '<0.05')
              // 2) relevo: el botón se oculta y aparece la hoja en la capa de vuelo, en el mismo lugar
              .add(() => {
                  S = rel(btn);
                  const E = rel(inboxRef.value);
                  const d = flightPath(S, E);
                  trail.setAttribute('d', d);
                  mask.setAttribute('d', d);
                  L = trail.getTotalLength();
                  mask.style.strokeDasharray = `${L} ${L}`;
                  gsap.set(trail, { opacity: 1 });
                  gsap.set(btn, { autoAlpha: 0 });
                  st.opacity = 1;
                  render();
              })
              // 3) se dobla: hoja → pliegue → avión
              .to(st, { k: 1, duration: 0.22, ease: 'power2.in' })
              .to(st, { k: 2, duration: 0.3, ease: 'back.out(1.6)' })
              // 4) despega, hace el rizo y vuela al sobre
              .to(st, { p: 1, duration: 1.7, ease: 'power1.inOut' }, '+=0.08')
              // el sobre se abre cuando el avión se acerca
              .to(st, { flap: FLAP_OPEN, duration: 0.3, ease: 'power2.out' }, '<1.1')
              .to(inboxRef.value, { color: cssVar('--text-primary'), duration: 0.3 }, '<')
              // 5) entra al sobre, la solapa se cierra y el sobre rebota
              .to(st, { scale: 0.2, opacity: 0, duration: 0.18, ease: 'power2.in' }, '>0.3')
              .to(st, { flap: FLAP_CLOSED, duration: 0.25, ease: 'power2.in' }, '<0.05')
              .to(inboxRef.value, { color: cssVar('--accent'), duration: 0.2 }, '<')
              .to(inboxRef.value, { y: 3, duration: 0.09, ease: 'power1.in', yoyo: true, repeat: 1 }, '>-0.05')
              .to(trail, { opacity: 0, duration: 0.5 }, '<');
        });
    });

    // El botón reaparece "desdoblándose": de cuadrado de papel a botón completo
    const unfold = (label) => new Promise((resolve) => {
        btnLabel.value = label;
        const btn = btnRef.value;
        if (!btn || prefersReducedMotion()) return resolve();
        ctx.add(() => {
            const btnText = btn.querySelector('.btn-text');
            gsap.set([btn, btnText], { clearProps: 'all' });
            const full = btn.offsetWidth;
            const side = btn.offsetHeight;
            const accent = cssVar('--accent');
            gsap.timeline({ onComplete: () => { gsap.set([btn, btnText], { clearProps: 'all' }); resolve(); } })
                .fromTo(btn,
                    { width: side, minWidth: 0, backgroundColor: PAPER, borderColor: PAPER, borderRadius: 4, autoAlpha: 0, scale: 0.6 },
                    { autoAlpha: 1, scale: 1, duration: 0.25, ease: 'back.out(2)' })
                .to(btn, { width: full, backgroundColor: accent, borderColor: accent, borderRadius: 10, duration: 0.45, ease: 'power3.inOut' })
                .fromTo(btnText, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out' }, '-=0.15');
        });
    });

    const resetInbox = () => {
        ctx.add(() => {
            setFlap(FLAP_CLOSED);
            gsap.to(badgeRef.value, { scale: 0, duration: 0.2, transformOrigin: '50% 50%' });
            gsap.to(inboxRef.value, { color: cssVar('--text-muted'), duration: 0.3, clearProps: 'color' });
        });
    };

    /* ---------- Flujo ---------- */
    const handleSubmit = async () => {
        if (status.value === 'sending') return;

        const invalid = validate();
        if (invalid) {
            errorMsg.value = invalid;
            status.value = 'error';
            return;
        }

        errorMsg.value = '';
        status.value = 'sending';
        const animate = !prefersReducedMotion();
        if (!animate) btnLabel.value = 'Enviando…';

        // la petición corre en paralelo con el vuelo
        const [result] = await Promise.all([send(), animate ? flyPlane() : Promise.resolve()]);

        if (result.ok) {
            if (animate) {
                await new Promise((resolve) => ctx.add(() => {
                    gsap.timeline({ onComplete: resolve })
                        .fromTo(badgeRef.value, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.4, ease: 'back.out(2.5)' })
                        .to({}, { duration: 0.5 });
                }));
            }
            form.firstName = '';
            form.lastName = '';
            form.email = '';
            form.message = '';
            status.value = 'sent';
        } else {
            errorMsg.value = result.error;
            if (animate) {
                ctx.add(() => {
                    gsap.timeline()
                        .to(inboxRef.value, { x: -3, duration: 0.06, repeat: 5, yoyo: true, ease: 'sine.inOut' })
                        .set(inboxRef.value, { x: 0 });
                });
                resetInbox();
            }
            status.value = 'error';
            await unfold('Reintentar');
        }
    };

    // "Enviar otro": vuelve el formulario y el botón se desdobla
    const again = () => {
        errorMsg.value = '';
        btnLabel.value = 'Enviar mensaje';
        pendingUnfold = !prefersReducedMotion();
        if (pendingUnfold) resetInbox();
        status.value = 'idle';
    };

    const onSwapEnter = () => {
        if (!pendingUnfold) return;
        pendingUnfold = false;
        nextTick(() => unfold('Enviar mensaje'));
    };
</script>

<template>
    <div class="page-content">
        <section class="contact">
            <div class="contact-container">
                <div class="contact-intro reveal" style="--d: 0ms">
                    <span class="eyebrow">Contacto</span>
                    <h1 class="contact-title">Trabajemos juntos</h1>
                    <p class="contact-sub">¿Tienes un proyecto en mente? Hablemos.</p>
                    <p class="availability">Disponible para proyectos freelance</p>
                </div>

                <div class="contact-grid">
                    <!-- Info -->
                    <div class="contact-info reveal" style="--d: 100ms">
                        <h3>Información</h3>

                        <div class="info-list">
                            <div class="info-item">
                                <div class="info-icon"><MapPin :size="16" :stroke-width="1.75" /></div>
                                <div>
                                    <span class="info-label">Ubicación</span>
                                    <span class="info-value">Chabihau, Yucatán, México</span>
                                </div>
                            </div>
                            <div class="info-item">
                                <div class="info-icon"><Mail :size="16" :stroke-width="1.75" /></div>
                                <div>
                                    <span class="info-label">Correo</span>
                                    <a class="info-value" href="mailto:pechcupul.inf1gc@gmail.com">pechcupul.inf1gc@gmail.com</a>
                                </div>
                            </div>
                            <div class="info-item">
                                <div class="info-icon"><Phone :size="16" :stroke-width="1.75" /></div>
                                <div>
                                    <span class="info-label">Teléfono</span>
                                    <a class="info-value" href="tel:+529911078633">+52 (991) 107-8633</a>
                                </div>
                            </div>
                        </div>

                        <div class="socials-block">
                            <span class="eyebrow">Redes</span>
                            <div class="socials">
                                <a href="https://github.com/edgarpech" target="_blank" rel="noopener" class="social" aria-label="GitHub">
                                    <Github :size="16" :stroke-width="1.75" />
                                </a>
                                <a href="https://linkedin.com/in/pechedgar" target="_blank" rel="noopener" class="social" aria-label="LinkedIn">
                                    <Linkedin :size="16" :stroke-width="1.75" />
                                </a>
                                <a href="https://twitter.com/_edgarpech" target="_blank" rel="noopener" class="social" aria-label="Twitter">
                                    <Twitter :size="16" :stroke-width="1.75" />
                                </a>
                                <a href="https://instagram.com/_edgarpech" target="_blank" rel="noopener" class="social" aria-label="Instagram">
                                    <Instagram :size="16" :stroke-width="1.75" />
                                </a>
                            </div>
                        </div>
                    </div>

                    <!-- Form -->
                    <div class="contact-form-wrapper reveal" style="--d: 180ms" ref="wrapperRef">
                        <div class="form-head">
                            <h3>Envíame un mensaje</h3>
                            <!-- Buzón: destino del avión de papel -->
                            <span class="inbox" ref="inboxRef" aria-hidden="true">
                                <svg viewBox="0 0 30 24" width="30" height="24">
                                    <rect class="inbox-body" x="2.5" y="5.5" width="25" height="16.5" rx="3" />
                                    <polyline ref="flapRef" class="inbox-flap" points="3.5,7.5 15,14.5 26.5,7.5" />
                                    <g ref="badgeRef" class="inbox-badge" transform="scale(0)">
                                        <circle cx="25" cy="6" r="5.5" />
                                        <path d="M22.6 6.1l1.6 1.6 3-3.2" />
                                    </g>
                                </svg>
                            </span>
                        </div>

                        <Transition name="swap" mode="out-in" @enter="onSwapEnter">
                        <!-- ── Enviado ── -->
                        <div v-if="status === 'sent'" class="form-success" key="sent">
                            <p class="success-title">¡Mensaje enviado!</p>
                            <p class="success-sub">Gracias por escribir. Te responderé lo antes posible.</p>
                            <button type="button" class="btn-ghost retry-btn" @click="again">
                                <RotateCcw :size="13" :stroke-width="2" />
                                Enviar otro
                            </button>
                        </div>

                        <!-- ── Formulario ── -->
                        <form v-else class="contact-form" key="form" @submit.prevent="handleSubmit" novalidate>
                            <div class="form-row">
                                <div class="form-field">
                                    <label for="firstName">Nombre</label>
                                    <input v-model="form.firstName" name="firstName" type="text" id="firstName" required :disabled="status === 'sending'" />
                                </div>
                                <div class="form-field">
                                    <label for="lastName">Apellido</label>
                                    <input v-model="form.lastName" name="lastName" type="text" id="lastName" required :disabled="status === 'sending'" />
                                </div>
                            </div>
                            <div class="form-field">
                                <label for="email">Correo</label>
                                <input v-model="form.email" name="email" type="email" id="email" autocomplete="email" required :disabled="status === 'sending'" />
                            </div>
                            <div class="form-field">
                                <label for="message">Mensaje</label>
                                <textarea v-model="form.message" name="message" id="message" rows="3" required :disabled="status === 'sending'"></textarea>
                            </div>

                            <!-- Error banner -->
                            <div v-if="status === 'error'" class="form-error">
                                <AlertTriangle :size="14" :stroke-width="2" />
                                {{ errorMsg }}
                            </div>

                            <button type="submit" class="btn-primary submit-btn" ref="btnRef"
                                :disabled="status === 'sending'">
                                <span class="btn-text">{{ btnLabel }}</span>
                            </button>
                        </form>
                        </Transition>

                        <!-- Capa del vuelo (coordenadas en px relativas a la tarjeta) -->
                        <svg class="flight" aria-hidden="true">
                            <defs>
                                <mask id="trail-reveal" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000">
                                    <path ref="trailMaskRef" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" />
                                </mask>
                            </defs>
                            <path ref="trailRef" class="trail" mask="url(#trail-reveal)" />
                            <g ref="planeRef" class="plane" style="opacity: 0">
                                <polygon v-for="i in 4" :key="i" />
                            </g>
                        </svg>
                    </div>
                </div>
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

    @media (prefers-reduced-motion: reduce) {
        .reveal { animation: none; opacity: 1; }
    }

    .contact {
        flex: 1;
        padding: 4.5rem 1rem 5.5rem;
        display: flex;
        justify-content: center;
    }

    @media (max-width: 639px) {
        .contact {
            padding-top: 4rem; /* deja libre la zona del botón flotante */
            padding-bottom: 4.5rem;
        }

        .contact-title {
            font-size: 1.35rem;
        }

        .contact-sub {
            font-size: 0.8125rem;
        }
    }

    .contact-container {
        width: 100%;
        max-width: 64rem;
        display: flex;
        flex-direction: column;
        gap: 1.75rem;
    }

    .contact-intro {
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.2rem;
    }

    .contact-title {
        font-size: 1.625rem;
        font-weight: 700;
        color: var(--text-primary);
        margin: 0;
    }

    .contact-sub {
        color: var(--text-muted);
        font-size: 0.875rem;
        margin: 0;
    }

    .availability {
        margin: 0.5rem 0 0;
        padding: 0.35rem 0.85rem;
        border-radius: 999px;
        border: 1px solid var(--border-soft);
        font-size: 0.75rem;
        color: var(--text-secondary);
    }

    .contact-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 1.25rem;
    }

    .contact-grid > *,
    .form-row > * {
        min-width: 0;
    }

    .contact-info,
    .contact-form-wrapper {
        background: rgb(var(--surface-rgb) / 0.6);
        border: 1px solid var(--border-subtle);
        border-radius: 1rem;
        padding: 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
    }

    .contact-form-wrapper {
        position: relative;
    }

    .form-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
    }

    /* ── Buzón ── */
    .inbox {
        display: inline-flex;
        color: var(--text-muted);
        flex-shrink: 0;
    }

    .inbox svg {
        overflow: visible;
    }

    .inbox-body,
    .inbox-flap {
        fill: none;
        stroke: currentColor;
        stroke-width: 1.6;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    .inbox-badge circle {
        fill: var(--accent);
        stroke: var(--bg-surface);
        stroke-width: 1.5;
    }

    .inbox-badge path {
        fill: none;
        stroke: var(--on-accent);
        stroke-width: 1.6;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    /* ── Capa de vuelo ── */
    .flight {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
        z-index: 5;
    }

    .trail {
        fill: none;
        stroke: var(--accent);
        stroke-width: 2;
        stroke-linecap: round;
        stroke-dasharray: 0.1 7;
        opacity: 0;
    }

    .plane polygon {
        stroke: rgba(0, 0, 0, 0.12);
        stroke-width: 0.5;
        stroke-linejoin: round;
    }

    /* ── Cambio formulario ↔ enviado ── */
    .swap-enter-active,
    .swap-leave-active {
        transition: opacity 0.3s ease, transform 0.3s ease;
    }

    .swap-enter-from {
        opacity: 0;
        transform: translateY(8px);
    }

    .swap-leave-to {
        opacity: 0;
        transform: translateY(-8px);
    }

    .contact-info h3,
    .contact-form-wrapper h3 {
        color: var(--text-primary);
        font-size: 1.0625rem;
        font-weight: 600;
        margin: 0;
    }

    .info-list {
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }

    .info-item {
        display: flex;
        align-items: flex-start;
        gap: 0.875rem;
    }

    .info-icon {
        width: 2.25rem;
        height: 2.25rem;
        border-radius: 0.625rem;
        background: rgb(var(--accent-rgb) / 0.08);
        color: var(--accent);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }

    .info-label {
        display: block;
        font-family: var(--font-mono);
        font-size: 0.6875rem;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 0.125rem;
    }

    .info-value {
        display: block;
        color: var(--text-primary);
        font-size: 0.8125rem;
        word-break: break-word;
        overflow-wrap: anywhere;
    }

    a.info-value {
        text-decoration: none;
        transition: color 0.2s ease;
    }

    a.info-value:hover {
        color: var(--accent);
    }

    .socials-block {
        display: flex;
        flex-direction: column;
        gap: 0.625rem;
        padding-top: 0.5rem;
        border-top: 1px solid var(--border-subtle);
    }

    .socials {
        display: flex;
        gap: 0.5rem;
    }

    .social {
        width: 2.25rem;
        height: 2.25rem;
        border-radius: 0.625rem;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid var(--border-subtle);
        color: var(--text-secondary);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.25s ease;
    }

    .social:hover {
        color: var(--text-primary);
        border-color: var(--text-secondary);
    }

    .contact-form {
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }

    .form-row {
        display: grid;
        grid-template-columns: 1fr;
        gap: 0.75rem;
    }

    @media (min-width: 480px) {
        .form-row {
            grid-template-columns: 1fr 1fr;
        }
    }

    .form-field {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
    }

    .form-field label {
        font-family: var(--font-mono);
        font-size: 0.6875rem;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    .form-field input,
    .form-field textarea {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid var(--border-subtle);
        border-radius: 0.5rem;
        padding: 0.625rem 0.875rem;
        color: var(--text-primary);
        font-family: inherit;
        font-size: 0.875rem;
        transition: all 0.2s ease;
        resize: vertical;
        width: 100%;
        min-width: 0;
    }

    .form-field input:focus,
    .form-field textarea:focus {
        outline: none;
        border-color: var(--accent);
        box-shadow: 0 0 0 3px rgb(var(--accent-rgb) / 0.1);
    }

    .submit-btn {
        margin-top: 0.5rem;
        width: 100%;
        justify-content: center;
        min-width: 11rem;
        height: 2.75rem;
        white-space: nowrap;
        overflow: hidden;
        transition: transform 0.2s ease;
    }

    .btn-text {
        display: inline-block;
        width: 100%;
        text-align: center;
        pointer-events: none;
    }

    /* ── Success state ── */
    .form-success {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.75rem;
        padding: 2.5rem 1rem;
        text-align: center;
    }

    .success-title {
        font-weight: 700;
        font-size: 1.125rem;
        color: var(--text-primary);
        margin: 0;
    }

    .success-sub {
        font-size: 0.8125rem;
        color: var(--text-muted);
        margin: 0;
    }

    .retry-btn {
        font-size: 0.8125rem;
        padding: 0.5rem 1rem;
        min-height: 0;
        margin-top: 0.5rem;
    }

    /* ── Error banner ── */
    .form-error {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 0.75rem;
        border-radius: 0.5rem;
        background: rgba(239, 68, 68, 0.08);
        border: 1px solid rgba(239, 68, 68, 0.25);
        color: #f87171;
        font-size: 0.8125rem;
        font-family: var(--font-mono);
    }

    @media (min-width: 640px) {
        .contact {
            padding: 5rem 1.5rem 2.5rem;
        }

        .contact-title {
            font-size: 2.25rem;
        }

        .contact-grid {
            grid-template-columns: 1fr 1.2fr;
            gap: 1.25rem;
        }

        .contact-info,
        .contact-form-wrapper {
            padding: 1.75rem;
        }

        .submit-btn {
            width: auto;
            align-self: flex-start;
        }
    }

    /* Pantallas de escritorio bajas: compactar para evitar scroll */
    @media (min-width: 640px) and (max-height: 820px) {
        .contact { padding-top: 4.6rem; padding-bottom: 1rem; }
        .contact-container { gap: 1rem; }
        .contact-title { font-size: 1.75rem; }
        .availability { margin-top: 0.3rem; padding: 0.25rem 0.75rem; }
        .contact-info,
        .contact-form-wrapper { padding: 1.1rem 1.4rem; gap: 0.9rem; }
        .contact-info h3,
        .contact-form-wrapper h3 { font-size: 1rem; }
        .info-list { gap: 0.6rem; }
        .contact-form { gap: 0.6rem; }
        .form-field { gap: 0.25rem; }
        .form-field input,
        .form-field textarea { padding: 0.5rem 0.8rem; }
        .submit-btn { margin-top: 0.25rem; }
    }
</style>
