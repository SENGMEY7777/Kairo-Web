<template>
  <div class="auth-page oauth-callback-page email-login-page">
    <section class="auth-panel">
      <div class="auth-form oauth-callback-card email-login-card" aria-live="polite">
        <div class="auth-form-logo">
          <BrandMark />
        </div>

        <div v-if="status === 'loading'">
          <h1>Signing you in…</h1>
          <p class="lead">Completing your secure KAIRO sign-in.</p>
        </div>

        <div v-else-if="status === 'success'">
          <div class="email-login-icon email-login-icon--success" aria-hidden="true">✓</div>
          <h1>Signed in successfully</h1>
          <p class="lead">Redirecting you to your KAIRO workspace.</p>
        </div>

        <div v-else>
          <div class="email-login-icon email-login-icon--error" aria-hidden="true">!</div>
          <h1>Sign-in link expired</h1>
          <p class="lead">{{ errorMessage }}</p>
          <RouterLink class="auth-submit reset-link-button" to="/login">Return to sign in</RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BrandMark from '@/components/branding/BrandMark.vue'
import { isInternalRedirect } from '@/app/router'
import { ApiError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const status = ref('loading')
const errorMessage = ref('This email sign-in link is invalid or has expired. Please request a new link.')

onMounted(async () => {
  const token = String(route.query.token || '').trim()
  if (!token) {
    status.value = 'error'
    return
  }

  try {
    await auth.loginWithEmailToken(token)
    status.value = 'success'
    const redirect = String(route.query.redirect || '')
    window.setTimeout(() => {
      router.replace(isInternalRedirect(redirect) ? redirect : { name: 'chat' })
    }, 500)
  } catch (error) {
    status.value = 'error'
    errorMessage.value = error instanceof ApiError ? error.message : errorMessage.value
  }
})
</script>

<style scoped>
.email-login-page {
  min-height: 100vh;
}

.email-login-card {
  max-width: 520px;
  text-align: center;
}

.email-login-icon {
  display: grid;
  width: 56px;
  height: 56px;
  margin: 12px auto 20px;
  place-items: center;
  border-radius: 50%;
  font-size: 30px;
  font-weight: 800;
}

.email-login-icon--success {
  color: #047857;
  background: #d1fae5;
}

.email-login-icon--error {
  color: #b42318;
  background: #fee4e2;
}

.reset-link-button {
  display: block;
  margin-top: 24px;
  text-align: center;
  text-decoration: none;
}
</style>
