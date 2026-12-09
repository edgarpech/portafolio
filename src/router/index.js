import { createRouter, createWebHistory } from 'vue-router';
import Home from '../views/Home.vue';

const routes = [
    { path: '/', component: Home },
    { path: '/proyectos', component: () => import('../views/Projects.vue') },
    { path: '/sobre-mi', component: () => import('../views/About.vue') },
    // El CV ahora vive dentro de "Sobre mí"; se conserva la URL antigua.
    { path: '/cv', redirect: '/sobre-mi' },
    { path: '/contacto', component: () => import('../views/Contact.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
];

export default createRouter({
    history: createWebHistory(),
    routes,
});
