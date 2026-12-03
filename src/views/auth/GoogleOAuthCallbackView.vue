<template>
  <div class="auth-page oauth-callback-page">
    <section class="auth-panel">
      <div class="auth-form oauth-callback-card">
        <div class="brand">
          <BrandMark />
          <span>KAIRO</span>
        </div>
        <h2>{{ errorMessage ? 'Google sign-in failed' : 'Signing you in…' }}</h2>
        <p class="lead">
          {{ errorMessage || 'Completing your secure Google authentication.' }}
        </p>
        <RouterLink v-if="errorMessage" class="auth-submit reset-link-button" to="/login">
          Return to sign in
        </RouterLink>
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
const errorMessage = ref('')

onMounted(async () => {
  const error = String(route.query.error || '').trim()
  const code = String(route.query.code || '').trim()

  if (error) {
    errorMessage.value = error
    return
  }

  if (!code) {
    errorMessage.value = 'The Google sign-in response was incomplete. Please try again.'
    return
  }

  try {
    await auth.loginWithGoogle(code)
    const redirect = String(route.query.redirect || '')
    router.replace(isInternalRedirect(redirect) ? redirect : { name: 'chat' })
  } catch (requestError) {
    errorMessage.value = requestError instanceof ApiError
      ? requestError.message
      : 'Google sign-in failed. Please try again.'
  }
})
</script>

<style scoped>
.oauth-callback-page {
  min-height: 100vh;
}

.oauth-callback-card {
  max-width: 520px;
}

.reset-link-button {
  display: block;
  text-align: center;
  text-decoration: none;
}
</style>
