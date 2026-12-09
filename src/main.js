import { createApp } from 'vue';
import './style.css';
import App from './App.vue';
import router from './router';

const app = createApp(App);
app.use(router);

// Espera a que el router resuelva la ruta antes de montar
// para que el navbar no marque "Inicio" un instante al recargar.
router.isReady().then(() => {
    app.mount('#app');
});
