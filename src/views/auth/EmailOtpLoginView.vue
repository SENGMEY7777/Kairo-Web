<template>
  <div class="auth-page auth-page--split email-otp-page">
    <aside class="auth-showcase" aria-label="KAIRO Workspace overview">
      <div class="auth-orb auth-orb--blue" aria-hidden="true"></div>
      <div class="auth-orb auth-orb--glass-lg" aria-hidden="true"></div>
      <div class="auth-orb auth-orb--glass-sm" aria-hidden="true"></div>
      <div class="auth-orb auth-orb--edge" aria-hidden="true"></div>

      <div class="auth-showcase-brand">
        <BrandMark />
        <span>KAIRO</span>
      </div>

      <div class="auth-showcase-bottom">
        <div class="auth-showcase-copy">
          <h2>Build reliable workflows, one step at a time</h2>
          <p>
            Your workspace, code context, and chats stay protected.<br />
            Approve tool execution and file edits before changes apply.<br />
            Monitor workflow runs, artifacts, and usage anytime.
          </p>
        </div>

        <div class="auth-showcase-pill">
          <div class="auth-pill-badges" aria-hidden="true">
            <span class="auth-pill-badge auth-pill-badge--kairo">
              <img :src="logoKairoUrl" alt="" />
            </span>
            <span class="auth-pill-badge auth-pill-badge--chat">
              <IconMessageCircle2 :size="15" stroke-width="2" />
            </span>
            <span class="auth-pill-badge auth-pill-badge--dag">
              <IconGitFork :size="15" stroke-width="2" />
            </span>
          </div>
          <div class="auth-pill-text">
            <strong>KAIRO AI Workspace</strong>
            <span>Real-time chat, file analysis, and governed workflows.</span>
          </div>
        </div>
      </div>
    </aside>

    <section class="auth-panel">
      <form class="auth-form oauth-callback-card email-otp-card" @submit.prevent="verifyOtp">
        <div class="auth-form-logo">
          <BrandMark />
        </div>

        <h1>Enter OTP code</h1>
        <p class="lead">Use the 6-character code we sent to your email, or click the sign-in button in Gmail.</p>

        <div class="email-otp-recipient">
          Code sent to <strong>{{ email || 'your email address' }}</strong>
        </div>

        <div v-if="formError" class="auth-error" role="alert">{{ formError }}</div>
        <div v-if="message" class="auth-success" role="status">{{ message }}</div>

        <div class="field">
          <label for="email-login-otp">OTP code</label>
          <input
            id="email-login-otp"
            v-model="otp"
            inputmode="text"
            autocomplete="one-time-code"
            maxlength="6"
            required
            autofocus
            placeholder="ABC123"
            :aria-invalid="Boolean(otpError)"
            aria-describedby="email-login-otp-error"
            :class="{ 'input-invalid': otpError }"
            @input="otpError = ''"
          />
          <small v-if="otpError" id="email-login-otp-error" class="field-error">{{ otpError }}</small>
        </div>

        <button class="auth-submit" type="submit" :disabled="auth.loading || isSubmitting">
          {{ auth.loading || isSubmitting ? 'Verifying…' : 'Continue with OTP code' }}
        </button>

        <button class="text-btn email-otp-resend" type="button" :disabled="isSubmitting" @click="resendLink">
          {{ isSubmitting ? 'Sending…' : 'Send link again' }}
        </button>

        <p class="email-otp-hint">Prefer one click? Open Gmail and select <strong>Sign in to KAIRO</strong>.</p>
        <p class="auth-switch">
          <RouterLink to="/login">Use a different email</RouterLink>
        </p>
      </form>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { IconMessageCircle2, IconGitFork } from '@tabler/icons-vue'
import logoKairoUrl from '@/assets/logo-kairo.png'
import BrandMark from '@/components/branding/BrandMark.vue'
import { isInternalRedirect } from '@/app/router'
import { api, ApiError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const email = ref(String(route.query.email || '').trim().toLowerCase())
const otp = ref('')
const otpError = ref('')
const formError = ref('')
const message = ref('')
const isSubmitting = ref(false)

const verifyOtp = async () => {
  formError.value = ''
  message.value = ''
  otpError.value = ''
  otp.value = otp.value.trim().toUpperCase()

  if (!email.value) {
    formError.value = 'Your email address is missing. Please start again.'
    return
  }

  if (!/^[A-Za-z0-9]{6}$/.test(otp.value)) {
    otpError.value = 'Enter the 6-character code from your email.'
    return
  }

  isSubmitting.value = true
  try {
    await auth.loginWithEmailOtp({ email: email.value, otp: otp.value })
    const redirect = String(route.query.redirect || '')
    router.replace(isInternalRedirect(redirect) ? redirect : { name: 'chat' })
  } catch (error) {
    otpError.value = error instanceof ApiError ? error.message : 'The OTP code is invalid or expired.'
  } finally {
    isSubmitting.value = false
  }
}

const resendLink = async () => {
  formError.value = ''
  message.value = ''
  otpError.value = ''
  if (!email.value) {
    formError.value = 'Your email address is missing. Please start again.'
    return
  }

  isSubmitting.value = true
  try {
    await api.requestEmailLogin(email.value)
    otp.value = ''
    message.value = 'A new OTP code and sign-in button were sent to your email.'
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Unable to send a new sign-in email.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.email-otp-page {
  min-height: 100vh;
}

.auth-showcase {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 0;
  padding: 28px;
  border: 1px solid #e6ecf7;
  border-radius: 20px;
  background: linear-gradient(160deg, #fafcff 0%, #eff4ff 48%, #dce7ff 100%);
  overflow: hidden;
}

.auth-orb {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.auth-orb--blue {
  top: 28%;
  right: 2%;
  width: 156px;
  height: 156px;
  background: radial-gradient(circle at 35% 30%, #93c5fd 0%, #3b82f6 58%, #2563eb 100%);
  filter: blur(2px);
  opacity: 0.9;
}

.auth-orb--glass-lg {
  top: -120px;
  right: -70px;
  width: 470px;
  height: 470px;
  border: 1px solid rgba(255, 255, 255, 0.88);
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.85) 0%, rgba(241, 245, 255, 0.45) 68%, rgba(219, 234, 254, 0.35) 100%);
  backdrop-filter: blur(18px);
}

.auth-orb--glass-sm {
  bottom: -90px;
  right: -130px;
  width: 440px;
  height: 440px;
  border: 1px solid rgba(255, 255, 255, 0.82);
  background: radial-gradient(circle at 28% 28%, rgba(255, 255, 255, 0.72) 0%, rgba(235, 243, 255, 0.35) 65%, rgba(191, 219, 254, 0.3) 100%);
  backdrop-filter: blur(22px);
}

.auth-orb--edge {
  bottom: 24%;
  left: -34px;
  width: 68px;
  height: 68px;
  background: radial-gradient(circle at 70% 35%, #60a5fa 0%, #2563eb 78%);
  filter: blur(2px);
  opacity: 0.75;
}

.auth-showcase-brand,
.auth-showcase-bottom {
  position: relative;
  z-index: 2;
}

.auth-showcase-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #0f172a;
  font-size: 16px;
  font-weight: 750;
  letter-spacing: -0.03em;
}

.auth-showcase-bottom {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.auth-showcase-copy h2 {
  margin: 0 0 10px;
  color: #0f172a;
  font-size: clamp(20px, 2vw, 24px);
  font-weight: 650;
  line-height: 1.25;
  letter-spacing: -0.025em;
}

.auth-showcase-copy p {
  margin: 0;
  color: #475569;
  font-size: 13.5px;
  line-height: 1.65;
}

.auth-showcase-pill {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.56);
  backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.auth-pill-badges {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.auth-pill-badge {
  display: inline-grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 2px solid #ffffff;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
}

.auth-pill-badge + .auth-pill-badge {
  margin-left: -8px;
}

.auth-pill-badge--kairo { background: #09090b; }
.auth-pill-badge--kairo img { width: 100%; height: 100%; object-fit: contain; }
.auth-pill-badge--chat { color: #4f46e5; background: #eef2ff; }
.auth-pill-badge--dag { color: #0f172a; background: #e2e8f0; }

.auth-pill-text {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1px;
}

.auth-pill-text strong { color: #0f172a; font-size: 13px; font-weight: 650; line-height: 1.3; }
.auth-pill-text span { color: #64748b; font-size: 12px; line-height: 1.35; }

.email-otp-card {
  max-width: 520px;
}

.email-otp-recipient {
  margin: 18px 0;
  padding: 12px;
  border: 1px solid #dbeafe;
  border-radius: 10px;
  color: #475569;
  background: #eff6ff;
  font-size: 13px;
  line-height: 1.5;
}

.email-otp-recipient strong {
  color: #1e3a8a;
  overflow-wrap: anywhere;
}

.email-otp-card input {
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.email-otp-resend {
  display: block;
  width: 100%;
  margin-top: 14px;
}

.email-otp-hint {
  margin: 22px 0 0;
  color: #64748b;
  font-size: 12px;
  line-height: 1.55;
  text-align: center;
}

.email-otp-hint strong {
  color: #334155;
}

.email-otp-card .auth-switch {
  margin-top: 16px;
}

@media (max-width: 900px) {
  .auth-showcase {
    display: none;
  }
}
</style>
