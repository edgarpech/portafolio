<script setup>
    import { ref, watch } from 'vue';
    import { RouterView, useRoute } from 'vue-router';
    import Navbar from './components/Navbar.vue';
    import Footer from './components/Footer.vue';
    import Backdrop from './components/Backdrop.vue';

    // El scroll vive en .scroll-area (no en window), así que el
    // scrollBehavior del router no aplica: reseteamos aquí al cambiar de ruta.
    const route = useRoute();
    const scrollArea = ref(null);
    watch(() => route.path, () => {
        scrollArea.value?.scrollTo({ top: 0 });
    });
</script>

<template>
    <Backdrop />
    <Navbar />
    <div class="app-shell">
        <main class="scroll-area" ref="scrollArea">
            <RouterView v-slot="{ Component, route }">
                <transition name="page" mode="out-in">
                    <component :is="Component" :key="route.path" />
                </transition>
            </RouterView>
        </main>
        <Footer />
    </div>
</template>

<style>
    .app-shell {
        position: relative;
        z-index: 1;
        height: 100dvh;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    .scroll-area {
        flex: 1 1 0;
        min-height: 0;
        overflow-y: auto;
        overflow-x: hidden;
        scroll-behavior: smooth;
    }

    /* Page transitions */
    .page-enter-active,
    .page-leave-active {
        transition: opacity 0.3s ease, transform 0.3s ease;
    }
    .page-enter-from {
        opacity: 0;
        transform: translateY(10px);
    }
    .page-leave-to {
        opacity: 0;
        transform: translateY(-6px);
    }
</style>
