import { createApp } from 'vue';
import './style.css';
import App from './App.vue';
import router from './router';

const app = createApp(App);
app.use(router);

// Montar tras resolver la ruta, para que el navbar no marque "Inicio" al recargar.
router.isReady().then(() => {
    app.mount('#app');
});
