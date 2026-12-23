<template>
  <div class="oauth-callback-page" aria-hidden="true"></div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isInternalRedirect } from '@/app/router'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

onMounted(async () => {
  const error = String(route.query.error || '').trim()
  const code = String(route.query.code || '').trim()

  if (error) {
    router.replace({ name: 'login' })
    return
  }

  if (!code) {
    router.replace({ name: 'login' })
    return
  }

  try {
    await auth.loginWithGoogle(code)
    const redirect = String(route.query.redirect || '')
    router.replace(isInternalRedirect(redirect) ? redirect : { name: 'chat' })
  } catch {
    router.replace({ name: 'login' })
  }
})
</script>

<style scoped>
.oauth-callback-page {
  display: none;
}
</style>
