import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'forum',
      component: () => import('@/views/ForumView.vue'),
    },
    {
      // Compatibilidad: la home vive en `/`. /forum queda como redirect.
      path: '/forum',
      redirect: '/',
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guest: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { guest: true },
    },
    {
      path: '/forum/:categorySlug',
      name: 'category',
      component: () => import('@/views/CategoryView.vue'),
    },
    {
      path: '/forum/:categorySlug/f/:forumSlug',
      name: 'forum-threads',
      component: () => import('@/views/ForumThreadView.vue'),
    },
    {
      path: '/forum/:categorySlug/:threadSlug',
      name: 'thread',
      component: () => import('@/views/ForumOrThreadView.vue'),
    },
    {
      path: '/resources',
      name: 'resources',
      component: () => import('@/views/ResourcesView.vue'),
    },
    {
      path: '/resources/create',
      name: 'create-resource',
      component: () => import('@/views/CreateResourceView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/resources/:categorySlug',
      name: 'resources-category',
      component: () => import('@/views/ResourcesView.vue'),
    },
    {
      path: '/resources/:categorySlug/:resourceSlug',
      name: 'resource-detail',
      component: () => import('@/views/ResourceDetailView.vue'),
    },
    {
      path: '/create-thread',
      name: 'create-thread',
      component: () => import('@/views/CreateThreadView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('@/views/ProfileView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/profile/edit',
      name: 'edit-profile',
      component: () => import('@/views/EditProfileView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/search',
      name: 'search',
      component: () => import('@/views/SearchView.vue'),
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/views/AdminView.vue'),
      meta: { requiresAuth: true, requiresStaff: true },
    },
  ],
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // Initialize auth on first load
  await authStore.initAuth()

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next({ name: 'login', query: { redirect: to.fullPath } })
  } else if (to.meta.requiresStaff && !authStore.isModerator) {
    next({ name: 'forum' })
  } else if (to.meta.guest && authStore.isAuthenticated) {
    next({ name: 'forum' })
  } else {
    next()
  }
})

export default router