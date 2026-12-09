<template>
    <nav class="navbar" aria-label="Principal">
        <!-- Escritorio: barra tipo píldora (oculta en móvil) -->
        <div class="navbar-inner">
            <router-link v-for="link in links" :key="link.path" :to="link.path" class="nav-link"
                :class="{ 'nav-active': isActive(link.path) }">
                <NavIcon :name="link.icon" :size="18" :active="isActive(link.path)" />
                <span class="nav-label">{{ link.name }}</span>
            </router-link>
        </div>

        <!-- Móvil: zonas de destino visibles mientras se arrastra el FAB -->
        <div class="drop-zones" :class="{ 'is-visible': isDragging }" aria-hidden="true">
            <span v-for="c in VALID" :key="c"
                class="drop-zone" :class="['dz-' + c, { 'is-target': targetCorner === c }]"></span>
        </div>

        <!-- Móvil: FAB (oculto en escritorio) -->
        <div class="fab-cluster"
            ref="fabClusterRef"
            :class="[
                'fab-corner-' + corner,
                { 'is-open': isOpen, 'is-dragging': isDragging, 'is-pressing': isPressing, 'is-ready': isReady }
            ]"
            v-click-outside="closeMenu">

            <button type="button" class="fab-trigger"
                :aria-expanded="isOpen"
                aria-haspopup="menu"
                :aria-label="isOpen ? 'Cerrar menú' : `Abrir menú, estás en ${activeLink.name}`"
                @click="onTriggerClick"
                @pointerdown="onPointerDown"
                @contextmenu.prevent>
                <!-- Anillo que se llena mientras se mantiene presionado -->
                <svg class="fab-ring" viewBox="0 0 56 56" aria-hidden="true">
                    <circle cx="28" cy="28" r="26" />
                </svg>
                <span class="fab-icon" v-show="!isOpen">
                    <NavIcon :name="activeLink.icon" :size="20" active />
                </span>
                <span class="fab-icon" v-show="isOpen" aria-hidden="true">
                    <X :size="20" :stroke-width="2.25" />
                </span>

                <!-- Coachmark: solo hasta que el usuario lo mueva una vez -->
                <Transition name="tip">
                    <span v-if="showTip" class="fab-tip" role="status">
                        <Move :size="13" :stroke-width="2" />
                        Mantén presionado para moverme
                    </span>
                </Transition>
            </button>

            <ul class="fab-stack" role="menu" :aria-hidden="!isOpen">
                <li v-for="(link, i) in inactiveLinks" :key="link.path"
                    class="fab-item"
                    :style="{ '--i': i }"
                    role="none">
                    <router-link :to="link.path" class="fab-action" role="menuitem"
                        :tabindex="isOpen ? 0 : -1"
                        @click="closeMenu">
                        <span class="fab-action-label">{{ link.name }}</span>
                        <span class="fab-action-icon">
                            <NavIcon :name="link.icon" :size="18" />
                        </span>
                    </router-link>
                </li>
                <li class="fab-item fab-footnote" :style="{ '--i': inactiveLinks.length }" role="none" aria-hidden="true">
                    <Move :size="11" :stroke-width="2" />
                    Mantén presionado el botón para moverlo
                </li>
            </ul>
        </div>
    </nav>
</template>

<script setup>
    import { ref, computed, onMounted, onUnmounted } from 'vue';
    import { useRoute } from 'vue-router';
    import { X, Move } from 'lucide-vue-next';
    import NavIcon from './NavIcon.vue';

    const route = useRoute();
    const isOpen = ref(false);

    const links = [
        { path: '/', name: 'Inicio', icon: 'home' },
        { path: '/sobre-mi', name: 'Sobre mí', icon: 'about' },
        { path: '/proyectos', name: 'Proyectos', icon: 'projects' },
        { path: '/contacto', name: 'Contacto', icon: 'contact' }
    ];

    const isActive = (path) => (route.path.startsWith(path) && path !== '/') || route.path === path;

    const activeLink = computed(() => links.find(l => isActive(l.path)) || links[0]);
    const inactiveLinks = computed(() => links.filter(l => l.path !== activeLink.value.path));

    const closeMenu = () => { isOpen.value = false; };

    /* ---------- FAB: mantener presionado → arrastrar → soltar en una esquina ---------- */
    const CORNER_KEY = 'fab-corner';
    const MOVED_KEY = 'fab-moved';
    const VALID = ['tl', 'tr', 'bl', 'br'];
    const HOLD_MS = 450;

    const corner = ref('tr');
    const targetCorner = ref(null);
    const fabClusterRef = ref(null);
    const isPressing = ref(false);
    const isDragging = ref(false);
    const showTip = ref(false);
    const isReady = ref(false); // activa la transición de esquina solo después de la carga

    let pressTimer = null;
    let tipTimers = [];
    let startX = 0, startY = 0;
    let didDrag = false;

    const storage = {
        get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
        set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
    };

    const cornerAt = (x, y) =>
        (y < window.innerHeight / 2 ? 't' : 'b') + (x < window.innerWidth / 2 ? 'l' : 'r');

    const hideTip = () => {
        tipTimers.forEach(clearTimeout);
        tipTimers = [];
        showTip.value = false;
    };

    const onTriggerClick = (e) => {
        if (didDrag) {
            didDrag = false;
            e.preventDefault();
            return;
        }
        isOpen.value = !isOpen.value;
    };

    const onPointerDown = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        hideTip();
        startX = e.clientX;
        startY = e.clientY;
        didDrag = false;
        isPressing.value = true;
        pressTimer = setTimeout(enterDragMode, HOLD_MS);
        window.addEventListener('pointermove', onPointerMove, { passive: false });
        window.addEventListener('pointerup', onPointerUp, { once: true });
        window.addEventListener('pointercancel', onPointerUp, { once: true });
    };

    const enterDragMode = () => {
        pressTimer = null;
        isPressing.value = false;
        isDragging.value = true;
        targetCorner.value = corner.value;
        if (isOpen.value) closeMenu();
        if (navigator.vibrate) navigator.vibrate(15);
        if (fabClusterRef.value) fabClusterRef.value.style.willChange = 'transform';
    };

    const cancelPress = () => {
        if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
        isPressing.value = false;
        window.removeEventListener('pointermove', onPointerMove);
    };

    const onPointerMove = (e) => {
        if (!isDragging.value) {
            // Si el dedo se mueve antes de tiempo, era un scroll/tap: cancelar
            if (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8) cancelPress();
            return;
        }
        e.preventDefault();
        didDrag = true;
        targetCorner.value = cornerAt(e.clientX, e.clientY);
        const el = fabClusterRef.value;
        if (el) el.style.transform = `translate(${e.clientX - startX}px, ${e.clientY - startY}px)`;
    };

    const onPointerUp = (e) => {
        cancelPress();
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        if (!isDragging.value) return;

        const el = fabClusterRef.value;
        if (el) {
            // Quitar el transform del arrastre sin animar; la transición CSS anima el "snap"
            el.style.transition = 'none';
            el.style.transform = '';
            el.style.willChange = '';
            el.getBoundingClientRect();
            el.style.transition = '';
        }

        const next = cornerAt(e.clientX ?? startX, e.clientY ?? startY);
        corner.value = next;
        storage.set(CORNER_KEY, next);
        storage.set(MOVED_KEY, '1');
        isDragging.value = false;
        targetCorner.value = null;
        didDrag = true;
    };

    const handleEsc = (e) => {
        if (e.key === 'Escape' && isOpen.value) closeMenu();
    };

    const vClickOutside = {
        mounted(el, binding) {
            el.__clickOutside = (event) => {
                if (!el.contains(event.target)) binding.value(event);
            };
            document.addEventListener('click', el.__clickOutside, true);
        },
        unmounted(el) {
            document.removeEventListener('click', el.__clickOutside, true);
        }
    };

    onMounted(() => {
        const saved = storage.get(CORNER_KEY);
        if (saved && VALID.includes(saved)) corner.value = saved;
        // Espera dos cuadros: la esquina guardada ya está pintada y no se anima desde la por defecto
        requestAnimationFrame(() => requestAnimationFrame(() => { isReady.value = true; }));
        document.addEventListener('keydown', handleEsc);

        // Coachmark en móvil hasta que el usuario haya movido el botón una vez
        const isMobile = window.matchMedia('(max-width: 639px)').matches;
        if (isMobile && !storage.get(MOVED_KEY)) {
            tipTimers.push(setTimeout(() => { showTip.value = true; }, 1800));
            tipTimers.push(setTimeout(() => { showTip.value = false; }, 7000));
        }
    });

    onUnmounted(() => {
        document.removeEventListener('keydown', handleEsc);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        if (pressTimer) clearTimeout(pressTimer);
        hideTip();
    });
</script>

<style scoped>
    .navbar {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 50;
        display: flex;
        justify-content: center;
        padding: 1rem;
    }

    .navbar-inner {
        display: flex;
        gap: 0.25rem;
        padding: 0.35rem;
        border-radius: 999px;
        background: rgb(var(--bg-rgb) / 0.8);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid var(--border-soft);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
    }

    .nav-link {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.5rem 1rem;
        border-radius: 999px;
        color: var(--text-secondary);
        text-decoration: none;
        transition: color 0.2s ease, background 0.2s ease;
        white-space: nowrap;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
    }

    .nav-link:hover {
        color: var(--text-primary);
        background: rgba(242, 238, 232, 0.06);
    }

    .nav-active,
    .nav-active:hover {
        color: var(--bg-base);
        background: var(--text-primary);
    }

    .nav-label {
        font-size: 0.875rem;
        font-weight: 500;
    }

    .fab-cluster,
    .drop-zones {
        display: none;
    }

    /* ============================================
       Móvil: FAB arrastrable a cualquiera de las 4 esquinas
    ============================================ */
    @media (max-width: 639px) {
        .navbar {
            top: auto;
            bottom: 0;
            padding: 0;
            pointer-events: none;
        }

        .navbar-inner {
            display: none;
        }

        .fab-cluster {
            --fab-edge: max(14px, env(safe-area-inset-right));
            --fab-edge-y: max(14px, env(safe-area-inset-top));
            --fab-edge-y-bottom: calc(max(14px, env(safe-area-inset-bottom)) + 52px);
            --spring: cubic-bezier(0.34, 1.4, 0.5, 1);

            position: fixed;
            display: flex;
            flex-direction: column;
            gap: 0.55rem;
            pointer-events: auto;
            z-index: 60;
        }

        /* El "snap" animado a una esquina solo aplica tras la carga (al arrastrar) */
        .fab-cluster.is-ready {
            transition: top 0.4s var(--spring), bottom 0.4s var(--spring),
                        left 0.4s var(--spring), right 0.4s var(--spring);
        }

        .fab-cluster.is-dragging {
            transition: none !important;
        }

        .fab-corner-tr { top: var(--fab-edge-y); right: var(--fab-edge); align-items: flex-end; }
        .fab-corner-tl { top: var(--fab-edge-y); left: var(--fab-edge); align-items: flex-start; }
        .fab-corner-br { bottom: var(--fab-edge-y-bottom); right: var(--fab-edge); align-items: flex-end; flex-direction: column-reverse; }
        .fab-corner-bl { bottom: var(--fab-edge-y-bottom); left: var(--fab-edge); align-items: flex-start; flex-direction: column-reverse; }

        /* Fondo atenuado con el menú abierto */
        .fab-cluster::before {
            content: '';
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.5);
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.25s ease;
            z-index: -1;
        }

        .fab-cluster.is-open::before {
            opacity: 1;
        }

        /* ---------- Zonas de destino ---------- */
        .drop-zones {
            display: block;
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 55;
            opacity: 0;
            transition: opacity 0.2s ease;
        }

        .drop-zones.is-visible {
            opacity: 1;
        }

        .drop-zones.is-visible::before {
            content: '';
            position: absolute;
            inset: 0;
            background: rgba(0, 0, 0, 0.4);
        }

        .drop-zone {
            position: absolute;
            width: 48px;
            height: 48px;
            border-radius: 50%;
            border: 1.5px dashed rgba(242, 238, 232, 0.35);
            transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease;
        }

        .drop-zone.is-target {
            border-style: solid;
            border-color: var(--accent);
            background: rgb(var(--accent-rgb) / 0.15);
            transform: scale(1.15);
        }

        .dz-tl { top: max(14px, env(safe-area-inset-top)); left: max(14px, env(safe-area-inset-left)); }
        .dz-tr { top: max(14px, env(safe-area-inset-top)); right: max(14px, env(safe-area-inset-right)); }
        .dz-bl { bottom: calc(max(14px, env(safe-area-inset-bottom)) + 52px); left: max(14px, env(safe-area-inset-left)); }
        .dz-br { bottom: calc(max(14px, env(safe-area-inset-bottom)) + 52px); right: max(14px, env(safe-area-inset-right)); }

        /* ---------- Botón ---------- */
        .fab-trigger {
            position: relative;
            width: 48px;
            height: 48px;
            padding: 0;
            border-radius: 50%;
            border: none;
            cursor: pointer;
            background: var(--accent);
            color: var(--on-accent);
            display: grid;
            place-items: center;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
            transition: transform 0.3s var(--spring), background 0.25s ease;
            -webkit-tap-highlight-color: transparent;
            touch-action: none;
            /* Siempre en su propia capa y en píxeles enteros: el ícono no "brinca"
               1px al empezar/terminar la animación de presión */
            will-change: transform;
            user-select: none;
            -webkit-user-select: none;
            -webkit-touch-callout: none;
        }

        .fab-cluster.is-pressing .fab-trigger {
            transform: scale(0.94);
        }

        .fab-cluster.is-open .fab-trigger {
            background: var(--text-primary);
            color: var(--bg-base);
        }

        .fab-cluster.is-dragging .fab-trigger {
            transform: scale(1.12);
            box-shadow: 0 16px 32px rgba(0, 0, 0, 0.55);
            cursor: grabbing;
        }

        .fab-icon {
            grid-area: 1 / 1;
            display: grid;
            place-items: center;
            line-height: 0;
        }

        /* Anillo de progreso del "mantener presionado" */
        .fab-ring {
            position: absolute;
            inset: -4px;
            width: calc(100% + 8px);
            height: calc(100% + 8px);
            transform: rotate(-90deg);
            pointer-events: none;
        }

        .fab-ring circle {
            fill: none;
            stroke: var(--text-primary);
            stroke-width: 2.5;
            stroke-linecap: round;
            stroke-dasharray: 163.4;
            stroke-dashoffset: 163.4;
            opacity: 0;
            /* al soltar desaparece al instante: sin arco que se recoja */
            transition: none;
        }

        /* Solo se dibuja si se mantiene presionado: espera 150 ms (un toque normal
           dura menos) y termina justo a los 450 ms, cuando empieza el arrastre. */
        .fab-cluster.is-pressing .fab-ring circle {
            opacity: 1;
            stroke-dashoffset: 0;
            transition: stroke-dashoffset 0.3s linear 0.15s, opacity 0.05s linear 0.15s;
        }

        /* ---------- Coachmark ---------- */
        .fab-tip {
            position: absolute;
            top: 50%;
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
            padding: 0.45rem 0.7rem;
            border-radius: 0.6rem;
            background: var(--text-primary);
            color: var(--bg-base);
            font-size: 0.72rem;
            font-weight: 600;
            white-space: nowrap;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
            pointer-events: none;
            transform: translateY(-50%);
        }

        .fab-tip::after {
            content: '';
            position: absolute;
            top: 50%;
            border: 6px solid transparent;
            transform: translateY(-50%);
        }

        .fab-corner-tr .fab-tip, .fab-corner-br .fab-tip { right: calc(100% + 0.65rem); }
        .fab-corner-tr .fab-tip::after, .fab-corner-br .fab-tip::after { left: 100%; border-left-color: var(--text-primary); }
        .fab-corner-tl .fab-tip, .fab-corner-bl .fab-tip { left: calc(100% + 0.65rem); }
        .fab-corner-tl .fab-tip::after, .fab-corner-bl .fab-tip::after { right: 100%; border-right-color: var(--text-primary); }

        .tip-enter-active, .tip-leave-active { transition: opacity 0.25s ease; }
        .tip-enter-from, .tip-leave-to { opacity: 0; }

        /* ---------- Menú desplegable ---------- */
        .fab-stack {
            list-style: none;
            margin: 0;
            padding: 0;
            display: flex;
            flex-direction: inherit;
            align-items: inherit;
            gap: 0.45rem;
        }

        /* Los ítems solo cambian de opacidad, todos a la vez: sin desplazamiento
           ni escala, así nada parece "reacomodarse" al abrir o cerrar. */
        .fab-item {
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.15s ease;
        }

        .fab-cluster.is-open .fab-item {
            opacity: 1;
            pointer-events: auto;
        }

        .fab-action {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.3rem 0.4rem 0.3rem 0.85rem;
            border-radius: 999px;
            background: var(--bg-surface-2);
            border: 1px solid var(--border-soft);
            color: var(--text-primary);
            text-decoration: none;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
        }

        .fab-corner-tl .fab-action,
        .fab-corner-bl .fab-action {
            flex-direction: row-reverse;
            padding: 0.3rem 0.85rem 0.3rem 0.4rem;
        }

        .fab-action:active {
            transform: scale(0.96);
        }

        .fab-action-label {
            font-size: 0.8rem;
            font-weight: 500;
            white-space: nowrap;
        }

        .fab-action-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 1.8rem;
            height: 1.8rem;
            border-radius: 50%;
            background: rgba(242, 238, 232, 0.06);
            color: var(--text-secondary);
        }

        .fab-footnote {
            display: inline-flex;
            align-items: center;
            gap: 0.3rem;
            padding: 0 0.4rem;
            font-size: 0.65rem;
            color: var(--text-secondary);
        }

        @media (prefers-reduced-motion: reduce) {
            .fab-trigger, .fab-item, .fab-ring circle {
                transition: none !important;
            }
        }
    }
</style>
