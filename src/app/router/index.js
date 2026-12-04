import { createRouter, createWebHistory } from 'vue-router'

import { PRIVILEGED_ROLES } from '@/config/constants'
import { useAuthStore } from '@/stores/auth'

const appTitle = 'KAIRO'

const dashboardMeta = {
  requiresAuth: true,
  layout: 'dashboard',
}

const views = {
  chat: () => import('@/views/dashboard/DashboardView.vue'),
  overview: () => import('@/views/dashboard/DashboardOverviewView.vue'),
  projects: () => import('@/views/dashboard/ProjectsView.vue'),
  workflows: () => import('@/views/workflows/WorkflowsView.vue'),
  runDetail: () => import('@/views/workflows/RunDetailView.vue'),
  artifacts: () => import('@/views/dashboard/ArtifactsView.vue'),
  approvals: () => import('@/views/dashboard/ApprovalsView.vue'),
  telemetry: () => import('@/views/dashboard/TelemetryView.vue'),
  tools: () => import('@/views/dashboard/ToolsView.vue'),
  library: () => import('@/views/dashboard/LibraryView.vue'),
  explore: () => import('@/views/dashboard/ExploreView.vue'),
  history: () => import('@/views/dashboard/HistoryView.vue'),
  settings: () => import('@/views/dashboard/SettingsView.vue'),
  adminModule: () => import('@/views/admin/AdminModuleView.vue'),
  auth: () => import('@/views/auth/AuthView.vue'),
  googleOAuthCallback: () => import('@/views/auth/GoogleOAuthCallbackView.vue'),
  githubOAuthCallback: () => import('@/views/auth/GitHubOAuthCallbackView.vue'),
  emailLogin: () => import('@/views/auth/EmailLoginView.vue'),
  emailLoginOtp: () => import('@/views/auth/EmailOtpLoginView.vue'),
  landing: () => import('@/views/landing/LandingView.vue'),
  notFound: () => import('@/views/NotFoundView.vue'),
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      redirect: { name: 'chat' },
    },
    {
      path: '/home',
      redirect: { name: 'home' },
    },
    {
      path: '/landing',
      redirect: { name: 'home' },
    },
    {
      path: '/chat',
      name: 'chat',
      component: views.chat,
      meta: { layout: 'dashboard', title: 'AI Chat & Agent', disallowPrivileged: true },
    },
    {
      path: '/overview',
      name: 'overview',
      component: views.overview,
      meta: { ...dashboardMeta, title: 'Dashboard' },
    },
    {
      path: '/dashboard',
      redirect: { name: 'overview' },
    },
    {
      path: '/projects',
      name: 'projects',
      component: views.projects,
      meta: { ...dashboardMeta, title: 'Projects' },
    },
    {
      path: '/workflows',
      name: 'workflows',
      component: views.workflows,
      meta: { ...dashboardMeta, title: 'Workflows' },
    },
    {
      path: '/runs/:runId',
      name: 'run-detail',
      component: views.runDetail,
      meta: { ...dashboardMeta, title: 'Workflow run', allowDemo: true },
    },
    {
      path: '/artifacts',
      name: 'artifacts',
      component: views.artifacts,
      meta: { ...dashboardMeta, title: 'Artifacts' },
    },
    {
      path: '/approvals',
      name: 'approvals',
      component: views.approvals,
      meta: {
        ...dashboardMeta,
        title: 'Security approvals',
        roles: PRIVILEGED_ROLES,
      },
    },
    {
      path: '/telemetry',
      name: 'telemetry',
      component: views.telemetry,
      meta: { ...dashboardMeta, title: 'Telemetry' },
    },
    {
      path: '/tools',
      name: 'tools',
      component: views.tools,
      meta: { ...dashboardMeta, title: 'Tools' },
    },
    {
      path: '/library',
      name: 'library',
      component: views.library,
      meta: { ...dashboardMeta, title: 'Template library' },
    },
    {
      path: '/explore',
      name: 'explore',
      component: views.explore,
      meta: { ...dashboardMeta, title: 'Explore' },
    },
    {
      path: '/history',
      name: 'history',
      component: views.history,
      meta: { ...dashboardMeta, title: 'History' },
    },
    {
      path: '/settings',
      name: 'settings',
      component: views.settings,
      meta: { ...dashboardMeta, title: 'Settings' },
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: views.adminModule,
      props: { module: 'users' },
      meta: { ...dashboardMeta, title: 'Users', roles: PRIVILEGED_ROLES },
    },
    {
      path: '/admin/roles',
      name: 'admin-roles',
      component: views.adminModule,
      props: { module: 'roles' },
      meta: { ...dashboardMeta, title: 'Roles & Permissions', roles: PRIVILEGED_ROLES },
    },
    {
      path: '/admin/audit-logs',
      name: 'admin-audit-logs',
      component: views.adminModule,
      props: { module: 'audit-logs' },
      meta: { ...dashboardMeta, title: 'Audit Logs', roles: PRIVILEGED_ROLES },
    },
    {
      path: '/admin/health',
      name: 'admin-health',
      component: views.adminModule,
      props: { module: 'health' },
      meta: { ...dashboardMeta, title: 'System Health', roles: PRIVILEGED_ROLES },
    },
    {
      path: '/admin',
      redirect: { name: 'admin-users' },
    },
    {
      path: '/admin/login',
      name: 'admin-login',
      component: views.auth,
      props: { mode: 'admin' },
      meta: { guestOnly: true, title: 'Admin sign in' },
    },
    {
      path: '/login',
      name: 'login',
      component: views.auth,
      props: { mode: 'login' },
      meta: { guestOnly: true, title: 'Sign in' },
    },
    {
      path: '/register',
      name: 'register',
      redirect: { name: 'login' },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: views.auth,
      props: { mode: 'forgot' },
      meta: { guestOnly: true, title: 'Forgot password' },
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: views.auth,
      props: { mode: 'reset' },
      meta: { guestOnly: true, title: 'Reset password' },
    },
    {
      path: '/oauth/google/callback',
      name: 'google-oauth-callback',
      component: views.googleOAuthCallback,
      meta: { title: 'Google sign-in' },
    },
    {
      path: '/oauth/github/callback',
      name: 'github-oauth-callback',
      component: views.githubOAuthCallback,
      meta: { title: 'GitHub sign-in' },
    },
    {
      path: '/email-login',
      name: 'email-login',
      component: views.emailLogin,
      meta: { title: 'Email sign-in' },
    },
    {
      path: '/email-login/verify',
      name: 'email-login-otp',
      component: views.emailLoginOtp,
      meta: { title: 'Verify email sign-in' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: views.notFound,
      meta: { title: 'Page not found' },
    },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

const hasRequiredRole = (to, auth) => {
  const roles = to.meta.roles
  if (!Array.isArray(roles) || roles.length === 0) return true

  return roles.some((role) => String(role).toUpperCase() === String(auth.role).toUpperCase())
}

router.beforeEach((to) => {
  const auth = useAuthStore()
  const isPublicDemo = to.meta.allowDemo && String(to.params.runId).toLowerCase() === 'demo'

  if (to.meta.requiresAuth && !auth.isAuthenticated && !isPublicDemo) {
    const requiresPrivilegedRole = Array.isArray(to.meta.roles) && to.meta.roles.length > 0
    return {
      name: requiresPrivilegedRole ? 'admin-login' : 'login',
      query: { redirect: to.fullPath },
    }
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    return auth.isPrivileged ? { name: 'overview' } : { name: 'chat' }
  }

  if (to.meta.disallowPrivileged && auth.isAuthenticated && auth.isPrivileged) {
    return { name: 'overview' }
  }

  if (to.meta.requiresAuth && !hasRequiredRole(to, auth)) {
    return { name: 'overview' }
  }

  return true
})

router.afterEach((to) => {
  const title = to.meta.title ? `${appTitle}: ${to.meta.title}` : `${appTitle}: Chat, Work, Create & Innovate`
  document.title = title
})

export const isInternalRedirect = (value) => {
  const redirect = String(value || '')
  return redirect.startsWith('/') && !redirect.startsWith('//')
}

export default router
