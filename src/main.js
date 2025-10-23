import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import ImageViewer from './components/ImageViewer.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/:pathMatch(.*)*',
      name: 'ImageViewer',
      component: ImageViewer
    }
  ]
});

const app = createApp(App);
app.use(router);
app.mount('#app');
