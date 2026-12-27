<template>
  <div class="auth-page auth-page--split" :class="{ 'auth-page--recovery': isPasswordRecovery }">
    <AuthShowcase />

    <section class="auth-panel">
      <form class="auth-form" @submit.prevent="submit">
        <div class="auth-form-logo">
          <BrandMark />
        </div>
        <div v-if="isAdminMode" class="admin-role-pill">
          <IconShieldCheck :size="13" stroke-width="2" aria-hidden="true" />
          <span>Role: Admin</span>
        </div>
        <h1>{{ isOtpStep ? 'Enter verification code' : isForgotPasswordStep ? 'Choose a new password' : isForgot ? 'Forgot your password?' : isReset ? 'Choose a new password' : isAdminMode ? 'Admin sign in' : 'Welcome to KAIRO' }}</h1>
        <p class="lead">
          {{ isOtpStep
            ? 'Enter the 6-character code sent to your email address.'
            : isForgotPasswordStep
              ? 'Create a new password with at least 8 characters, including uppercase, lowercase, number, and symbol.'
              : isForgot
                ? 'Enter your email and we will send a verification code if an account exists.'
                : isReset
                  ? 'Create a new password with at least 8 characters, including uppercase, lowercase, number, and symbol.'
                  : isAdminMode
                    ? 'Sign in with your administrator credentials'
                    : 'Sign in to your account to get started' }}
        </p>

        <div v-if="!isPasswordRecovery" class="role-switcher" role="tablist" aria-label="Account role">
          <button
            type="button"
            role="tab"
            class="role-tab"
            :class="{ 'is-active': !isAdminMode }"
            :aria-selected="!isAdminMode"
            :disabled="auth.loading || isSubmitting"
            @click="selectAccountRole('DEVELOPER')"
          >
            <IconUser :size="15" stroke-width="1.9" aria-hidden="true" />
            <span>User</span>
          </button>
          <button
            type="button"
            role="tab"
            class="role-tab"
            :class="{ 'is-active': isAdminMode }"
            :aria-selected="isAdminMode"
            :disabled="auth.loading || isSubmitting"
            @click="selectAccountRole('ADMIN')"
          >
            <IconShieldCheck :size="15" stroke-width="1.9" aria-hidden="true" />
            <span>Admin</span>
          </button>
        </div>

        <div v-if="(formError || auth.authError) && countdownSeconds > 0" class="auth-error countdown-box" role="status" aria-live="polite">
          <IconClock :size="15" class="countdown-icon" />
          <span>Too many authentication attempts. Please try again in <strong>{{ formatCountdown(countdownSeconds) }}</strong>.</span>
        </div>
        <div v-else-if="formError || auth.authError" class="auth-error" role="alert" aria-live="polite">
          {{ formError || auth.authError }}
        </div>
        <div v-if="verificationMessage" class="auth-success" role="status" aria-live="polite">
          {{ verificationMessage }}
        </div>

        <div v-if="passwordResetCompleted" class="reset-complete">
          <RouterLink class="auth-submit reset-link-button" to="/login">Back to sign in</RouterLink>
        </div>

        <template v-else>
          <div v-if="!isPasswordRecovery && !isAdminMode" class="oauth-stack">
            <a
              class="oauth-button"
              :class="{ 'is-loading': pendingOAuth === 'google' }"
              :href="`${oauthBaseUrl}/developer/auth/google`"
              :aria-busy="pendingOAuth === 'google' ? 'true' : undefined"
              @click="handleOAuthClick($event, 'google')"
            >
              <span v-if="pendingOAuth === 'google'" class="btn-loading-spinner" aria-hidden="true"></span>
              <OAuthProviderIcon v-else provider="google" :size="18" />
              <span>{{ pendingOAuth === 'google' ? 'Connecting to Google…' : 'Continue with Google' }}</span>
            </a>
            <a
              class="oauth-button"
              :class="{ 'is-loading': pendingOAuth === 'github' }"
              :href="`${oauthBaseUrl}/developer/auth/github`"
              :aria-busy="pendingOAuth === 'github' ? 'true' : undefined"
              @click="handleOAuthClick($event, 'github')"
            >
              <span v-if="pendingOAuth === 'github'" class="btn-loading-spinner" aria-hidden="true"></span>
              <OAuthProviderIcon v-else provider="github" :size="18" />
              <span>{{ pendingOAuth === 'github' ? 'Connecting to GitHub…' : 'Continue with GitHub' }}</span>
            </a>
          </div>

          <div v-if="!isPasswordRecovery && !isAdminMode" class="oauth-divider">
            <span>Or</span>
          </div>

          <div v-if="!isReset && !isOtpStep && !isForgotPasswordStep" class="field">
            <label for="email">{{ isAdminMode ? 'Admin email' : 'Email' }}</label>
            <input
              id="email"
              v-model="email"
              name="email"
              required
              type="email"
              autocomplete="email"
              spellcheck="false"
              :enterkeyhint="isAdminMode ? 'next' : 'done'"
              :placeholder="isAdminMode ? 'admin@kairo.ai' : 'Enter your email'"
              :aria-invalid="Boolean(emailError)"
              aria-describedby="email-error"
              :class="{ 'input-invalid': emailError }"
            />
            <small v-if="emailError" id="email-error" class="field-error">{{ emailError }}</small>
          </div>

          <div v-if="isAdminMode" class="field" style="margin-top: 14px">
            <div class="field-label-row">
              <label for="admin-password">Password</label>
              <RouterLink class="forgot-link" to="/forgot-password">Forgot password?</RouterLink>
            </div>
            <div class="password-input">
              <input
                id="admin-password"
                v-model="password"
                name="password"
                required
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                enterkeyhint="done"
                placeholder="Enter your password"
                :aria-invalid="Boolean(passwordError)"
                aria-describedby="password-error"
                :class="{ 'input-invalid': passwordError }"
              />
              <button
                class="password-toggle"
                type="button"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                :aria-pressed="showPassword"
                :title="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
              >
                <IconEyeOff v-if="showPassword" :size="18" aria-hidden="true" />
                <IconEye v-else :size="18" aria-hidden="true" />
              </button>
            </div>
            <small v-if="passwordError" id="password-error" class="field-error">{{ passwordError }}</small>
          </div>

          <div v-if="isOtpStep" class="otp-email-note">
            Code sent to <strong>{{ email }}</strong>
          </div>

          <div v-if="isOtpStep" class="field" style="margin-top: 12px">
            <label for="otp">Verification code</label>
            <input
              id="otp"
              v-model="otp"
              name="otp"
              required
              inputmode="text"
              autocomplete="one-time-code"
              maxlength="6"
              enterkeyhint="done"
              placeholder="ABC123"
              :aria-invalid="Boolean(otpError)"
              aria-describedby="otp-error"
              :class="{ 'input-invalid': otpError }"
            />
            <small v-if="otpError" id="otp-error" class="field-error">{{ otpError }}</small>
          </div>

          <div v-if="isReset || isForgotPasswordStep" class="field" style="margin-top: 12px">
            <label for="password">New password</label>
            <div class="password-input">
              <input
                id="password"
                v-model="password"
                name="password"
                required
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                enterkeyhint="next"
                placeholder="Enter new password"
                :aria-invalid="Boolean(passwordError)"
                aria-describedby="password-error"
                :class="{ 'input-invalid': passwordError }"
              />
              <button
                class="password-toggle"
                type="button"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                :aria-pressed="showPassword"
                :title="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
              >
                <IconEyeOff v-if="showPassword" :size="18" aria-hidden="true" />
                <IconEye v-else :size="18" aria-hidden="true" />
              </button>
            </div>
            <small v-if="passwordError" id="password-error" class="field-error">{{ passwordError }}</small>
          </div>

          <div v-if="isReset || isForgotPasswordStep" class="field" style="margin-top: 12px">
            <label for="confirm">Confirm password</label>
            <div class="password-input">
              <input
                id="confirm"
                v-model="confirmPassword"
                name="confirm-password"
                required
                :type="showConfirmPassword ? 'text' : 'password'"
                autocomplete="new-password"
                enterkeyhint="done"
                placeholder="Confirm your password"
                :aria-invalid="Boolean(confirmPasswordError)"
                aria-describedby="confirm-password-error"
                :class="{ 'input-invalid': confirmPasswordError }"
              />
              <button
                class="password-toggle"
                type="button"
                :aria-label="showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'"
                :aria-pressed="showConfirmPassword"
                :title="showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'"
                @click="showConfirmPassword = !showConfirmPassword"
              >
                <IconEyeOff v-if="showConfirmPassword" :size="18" aria-hidden="true" />
                <IconEye v-else :size="18" aria-hidden="true" />
              </button>
            </div>
            <small v-if="confirmPasswordError" id="confirm-password-error" class="field-error">{{ confirmPasswordError }}</small>
          </div>

          <div v-if="isOtpStep" class="otp-actions">
            <button class="text-btn" type="button" :disabled="isSubmitting || resendingOtp" @click="useDifferentEmail">Use a different email</button>
            <button
              class="text-btn"
              type="button"
              :disabled="isSubmitting || resendingOtp"
              :aria-busy="resendingOtp ? 'true' : undefined"
              @click="requestOtp({ isResend: true })"
            >
              <span v-if="resendingOtp" class="btn-loading-spinner btn-loading-spinner--sm" aria-hidden="true"></span>
              <span>{{ resendingOtp ? 'Sending…' : 'Resend code' }}</span>
            </button>
          </div>

          <button
            class="auth-submit"
            type="submit"
            :disabled="auth.loading || isSubmitting || resendingOtp || countdownSeconds > 0"
            :aria-busy="(auth.loading || isSubmitting) ? 'true' : undefined"
          >
            <span v-if="auth.loading || isSubmitting" class="btn-loading-spinner" aria-hidden="true"></span>
            <span>{{ auth.loading || isSubmitting ? (isAdminMode ? 'Signing in…' : 'Please wait…') : (countdownSeconds > 0 ? `Try again in ${formatCountdown(countdownSeconds)}` : (isOtpStep ? 'Verify code' : isForgotPasswordStep ? 'Reset password' : isForgot ? 'Send verification code' : isReset ? 'Reset password' : isAdminMode ? 'Sign in as Admin' : 'Continue')) }}</span>
          </button>
        </template>

        <p v-if="isPasswordRecovery" class="auth-switch">
          Remembered your credentials?
          <RouterLink to="/login">Back to sign in</RouterLink>
        </p>

        <p class="auth-legal-note">
          {{ isAdminMode ? 'Restricted to authorized KAIRO administrators —' : 'Secure authentication for your KAIRO workspace —' }}
          <RouterLink to="/chat">Return to KAIRO Chat</RouterLink>
        </p>
      </form>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { IconClock, IconEye, IconEyeOff, IconShieldCheck, IconUser } from '@tabler/icons-vue'
import BrandMark from '@/components/branding/BrandMark.vue'
import AuthShowcase from '@/components/auth/AuthShowcase.vue'
import OAuthProviderIcon from '@/components/auth/OAuthProviderIcon.vue'
import { isInternalRedirect } from '@/app/router'
import { api, oauthBaseUrl, ApiError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({
  mode: { type: String, default: 'login' },
})

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const email = ref(String(route.query.email || ''))
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const verificationMessage = ref('')
const formError = ref('')
const emailError = ref('')
const passwordError = ref('')
const confirmPasswordError = ref('')
const otp = ref('')
const otpError = ref('')
const otpResetToken = ref('')
const recoveryStep = ref('email')
const isSubmitting = ref(false)
const resendingOtp = ref(false)
const pendingOAuth = ref('')
const passwordResetCompleted = ref(false)

const handleOAuthClick = (event, provider) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  if (pendingOAuth.value) {
    event.preventDefault()
    return
  }
  pendingOAuth.value = provider
}

const resetPendingOAuth = () => {
  pendingOAuth.value = ''
}

onMounted(() => {
  window.addEventListener('pageshow', resetPendingOAuth)
})

const countdownSeconds = ref(0)
let countdownTimer = null

const startCountdown = (seconds = 900) => {
  if (countdownTimer) clearInterval(countdownTimer)
  countdownSeconds.value = Math.max(1, Math.round(seconds))
  countdownTimer = setInterval(() => {
    countdownSeconds.value -= 1
    if (countdownSeconds.value <= 0) {
      clearInterval(countdownTimer)
      countdownTimer = null
      formError.value = ''
      auth.resetError()
    }
  }, 1000)
}

const formatCountdown = (totalSeconds) => {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  if (m > 0) {
    return `${m}m ${s < 10 ? '0' : ''}${s}s`
  }
  return `${s}s`
}

const parseSecondsFromText = (text) => {
  if (!text || typeof text !== 'string') return null
  const match = text.match(/(\d+)\s*(?:seconds?|secs?|s)\b/i)
  if (match) return Number.parseInt(match[1], 10)
  return null
}

watch(
  () => formError.value || auth.authError,
  (newVal) => {
    if (newVal && (newVal.includes('Too many authentication attempts') || newVal.includes('rate limit'))) {
      if (countdownSeconds.value <= 0) {
        const parsed = parseSecondsFromText(newVal)
        startCountdown(parsed || 900)
      }
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (countdownTimer) clearInterval(countdownTimer)
  window.removeEventListener('pageshow', resetPendingOAuth)
})

const isForgot = computed(() => props.mode === 'forgot')
const isReset = computed(() => props.mode === 'reset')
const isOtpStep = computed(() => isForgot.value && recoveryStep.value === 'otp')
const isForgotPasswordStep = computed(() => isForgot.value && recoveryStep.value === 'password')
const isPasswordRecovery = computed(() => isForgot.value || isReset.value)
const selectedRole = ref(props.mode === 'admin' ? 'ADMIN' : 'DEVELOPER')
const isAdminMode = computed(() => !isPasswordRecovery.value && selectedRole.value === 'ADMIN')
const resetToken = computed(() => String(route.query.token || route.query.reset_token || '').trim())

watch(
  () => props.mode,
  (mode) => {
    selectedRole.value = mode === 'admin' ? 'ADMIN' : 'DEVELOPER'
    formError.value = ''
    emailError.value = ''
    passwordError.value = ''
    confirmPasswordError.value = ''
    otpError.value = ''
    auth.resetError()
  },
)

const selectAccountRole = (nextRole) => {
  if (selectedRole.value === nextRole || isSubmitting.value || auth.loading) return
  selectedRole.value = nextRole
  formError.value = ''
  emailError.value = ''
  passwordError.value = ''
  verificationMessage.value = ''
  auth.resetError()
  if (nextRole === 'DEVELOPER') {
    password.value = ''
  }
  const targetName = nextRole === 'ADMIN' ? 'admin-login' : 'login'
  if (route.name !== targetName) {
    router.replace({ name: targetName, query: route.query })
  }
}

const passwordPolicy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,128}$/

const validatePasswordField = () => {
  if (!isReset.value && !isForgotPasswordStep.value) return true

  passwordError.value = passwordPolicy.test(password.value)
    ? ''
    : 'Password must be 8–128 characters and include uppercase, lowercase, number, and one of @$!%*?&.'

  return !passwordError.value
}

const validateForm = () => {
  emailError.value = ''
  passwordError.value = ''
  confirmPasswordError.value = ''
  otpError.value = ''

  if (!isReset.value && !isForgotPasswordStep.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
    emailError.value = 'Please enter a valid email address.'
  }

  if (isAdminMode.value && !password.value) {
    passwordError.value = 'Please enter your password.'
  }

  if (isReset.value || isForgotPasswordStep.value) validatePasswordField()

  if ((isReset.value || isForgotPasswordStep.value) && password.value !== confirmPassword.value) {
    confirmPasswordError.value = 'Passwords do not match.'
  }

  if (isOtpStep.value && !/^[A-Za-z0-9]{6}$/.test(otp.value.trim())) {
    otpError.value = 'Enter the 6-character verification code.'
  }

  return !emailError.value && !passwordError.value && !confirmPasswordError.value && !otpError.value
}

const requestOtp = async ({ isResend = false } = {}) => {
  email.value = email.value.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
    emailError.value = 'Please enter a valid email address.'
    return
  }

  formError.value = ''
  verificationMessage.value = ''
  if (isResend) resendingOtp.value = true
  else isSubmitting.value = true
  try {
    await api.sendPasswordResetOtp({ email: email.value })
    recoveryStep.value = 'otp'
    otp.value = ''
    verificationMessage.value = 'If an account exists for this email, a verification code will be sent shortly.'
  } catch (error) {
    if (error?.status === 429 || error?.retryAfter) {
      startCountdown(error.retryAfter || parseSecondsFromText(error.message) || 300)
    }
    formError.value = error instanceof ApiError ? error.message : 'Unable to send the verification code.'
  } finally {
    resendingOtp.value = false
    isSubmitting.value = false
  }
}

const verifyOtp = async () => {
  formError.value = ''
  verificationMessage.value = ''
  otp.value = otp.value.trim()
  if (!/^[A-Za-z0-9]{6}$/.test(otp.value)) {
    otpError.value = 'Enter the 6-character verification code.'
    return
  }

  isSubmitting.value = true
  try {
    const response = await api.verifyPasswordResetOtp({ email: email.value, otp: otp.value })
    const data = response?.data || response || {}
    otpResetToken.value = data.reset_token || data.resetToken || ''
    if (!otpResetToken.value) {
      throw new Error('The verification code was accepted, but no reset token was returned.')
    }
    recoveryStep.value = 'password'
    verificationMessage.value = 'Code verified. Choose a new password.'
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'The verification code is invalid or expired.'
  } finally {
    isSubmitting.value = false
  }
}

const completePasswordReset = async (token) => {
  if (!token) {
    formError.value = 'This password reset session is missing its token. Please request a new code.'
    return
  }

  isSubmitting.value = true
  try {
    await api.resetPassword({
      token,
      password: password.value,
      confirm_password: confirmPassword.value,
    })
    passwordResetCompleted.value = true
    verificationMessage.value = 'Password reset successfully. You can sign in with your new password.'
    password.value = ''
    confirmPassword.value = ''
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Unable to reset your password.'
  } finally {
    isSubmitting.value = false
  }
}

const useDifferentEmail = () => {
  recoveryStep.value = 'email'
  otp.value = ''
  otpResetToken.value = ''
  verificationMessage.value = ''
  formError.value = ''
}

const submit = async () => {
  if (countdownSeconds.value > 0) return
  formError.value = ''
  verificationMessage.value = ''
  auth.resetError()
  email.value = email.value.trim()

  if (!validateForm()) return

  if (isForgot.value && recoveryStep.value === 'email') {
    await requestOtp()
    return
  }

  if (isOtpStep.value) {
    await verifyOtp()
    return
  }

  if (isForgotPasswordStep.value) {
    await completePasswordReset(otpResetToken.value)
    return
  }

  if (isReset.value) {
    await completePasswordReset(resetToken.value)
    return
  }

  if (isAdminMode.value) {
    isSubmitting.value = true
    try {
      const loggedInUser = await auth.login({
        email: email.value,
        password: password.value,
        accountType: 'ADMIN',
      })
      const isPriv = ['ADMIN', 'OPERATOR'].includes(String(auth.role || loggedInUser?.role || '').toUpperCase())
      const redirect = String(route.query.redirect || '')
      router.replace(isInternalRedirect(redirect) ? redirect : (isPriv ? { name: 'overview' } : { name: 'chat' }))
    } catch (error) {
      if (error?.status === 429 || error?.code === 'AUTH_RATE_LIMITED' || error?.retryAfter) {
        startCountdown(error.retryAfter || parseSecondsFromText(error.message) || 900)
      }
      formError.value = error instanceof ApiError ? error.message : 'Invalid admin credentials.'
    } finally {
      isSubmitting.value = false
    }
    return
  }

  isSubmitting.value = true
  try {
    await api.requestEmailLogin(email.value)
    const redirect = String(route.query.redirect || '')
    const query = { email: email.value }
    if (isInternalRedirect(redirect)) query.redirect = redirect
    router.replace({ name: 'email-login-otp', query })
  } catch (error) {
    if (error?.status === 429 || error?.retryAfter) {
      startCountdown(error.retryAfter || parseSecondsFromText(error.message) || 900)
    }
    formError.value = error instanceof ApiError ? error.message : 'Unable to send the sign-in link.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.auth-panel .field {
  margin-top: 0;
}

.admin-role-pill {
  display: flex;
  width: fit-content;
  align-items: center;
  justify-content: center;
  gap: 5px;
  margin: 0 auto 10px;
  padding: 4px 10px;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  color: #334155;
  background: #f8fafc;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.2;
}

.role-switcher {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  margin: -2px 0 20px;
  border: 1px solid #e2e8f0;
  border-radius: 11px;
  background: #f8fafc;
}

.role-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  color: #64748b;
  background: transparent;
  font: inherit;
  font-size: 13px;
  font-weight: 550;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.role-tab:hover:not(.is-active):not(:disabled) {
  color: #0f172a;
}

.role-tab.is-active {
  color: #0f172a;
  background: #ffffff;
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08), 0 1px 1px rgba(15, 23, 42, 0.04);
}

.role-tab:focus-visible {
  outline: 2px solid #111827;
  outline-offset: 2px;
}

.role-tab:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}

.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.forgot-link {
  color: #4f46e5;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.forgot-link:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.oauth-stack {
  display: grid;
  gap: 10px;
}

.oauth-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 10px;
  color: #111827;
  background: #f3f4f6;
  font-size: 13.5px;
  font-weight: 550;
  text-decoration: none;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.oauth-button:hover {
  border-color: #e5e7eb;
  background: #eaecef;
}

.oauth-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 18px 0;
  color: #94a3b8;
  font-size: 12px;
  font-weight: 500;
}

.oauth-divider::before,
.oauth-divider::after {
  content: '';
  height: 1px;
  flex: 1;
  background: #e5e7eb;
}

.reset-complete {
  display: grid;
  gap: 14px;
}

.reset-link-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
}

.otp-email-note {
  margin-top: 12px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

.otp-email-note strong {
  color: #1e293b;
  font-weight: 700;
}

.otp-actions {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
}

.oauth-button.is-loading {
  cursor: wait;
  opacity: 0.85;
}

.text-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  color: #4f46e5;
  background: transparent;
  font-size: 12px;
  font-weight: 650;
}

.text-btn:hover {
  text-decoration: underline;
}

.text-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.password-input {
  display: flex;
  align-items: center;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #ffffff;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.password-input:focus-within {
  border-color: #111827;
  box-shadow: 0 0 0 3px rgba(17, 24, 39, 0.08);
}

.auth-form .password-input input {
  min-width: 0;
  flex: 1;
  border: 0;
  background: transparent;
  box-shadow: none;
}

.auth-form .password-input input:focus {
  border: 0;
  box-shadow: none;
}

.password-input button {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 42px;
  height: 42px;
  border: 0;
  padding: 10px 12px;
  color: #4b5563;
  background: transparent;
  font-weight: 650;
  cursor: pointer;
}

.password-input button:hover {
  color: #111827;
}

.auth-form input.input-invalid {
  border-color: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.08);
}

.field-error {
  display: block;
  margin-top: 5px;
  color: #dc2626;
  font-size: 11.5px;
  line-height: 1.4;
}

.countdown-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff1f2;
  border-color: #fecdd3;
  color: #be123c;
  font-weight: 500;
  line-height: 1.45;
}

.countdown-icon {
  flex-shrink: 0;
  color: #e11d48;
}

.countdown-box strong {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #9f1239;
}

.auth-legal-note {
  margin: 14px 0 0;
  color: #64748b;
  font-size: 11.5px;
  line-height: 1.5;
  text-align: center;
}

.auth-legal-note a {
  color: #2563eb;
  font-weight: 550;
  text-decoration: none;
}

.auth-legal-note a:hover {
  text-decoration: underline;
}

.auth-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

@media (max-width: 900px) {
  .auth-showcase {
    display: none;
  }
}
</style>
