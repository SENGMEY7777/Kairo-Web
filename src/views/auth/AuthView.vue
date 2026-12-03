<template>
  <div class="auth-page" :class="{ 'auth-page--register': isRegister, 'auth-page--recovery': isPasswordRecovery }">
    <section class="auth-art">
      <div class="brand">
        <BrandMark />
        <span>KAIRO</span>
      </div>
      <div class="art-copy">
        <template v-if="isRegister">
          <h1>Build, verify,<br /><em>and ship faster.</em></h1>
          <p>Create your Kairo AI account and turn software ideas into reliable, reviewable workflows.</p>
        </template>
        <template v-else-if="isPasswordRecovery">
          <h1>Get back to<br /><em>your workspace.</em></h1>
          <p>Use a secure verification code to choose a new password and return to your Kairo workspace.</p>
        </template>
        <template v-else>
          <h1>Make work<br /><em>feel lighter.</em></h1>
          <p>One calm workspace for questions, safe automations, and workflows that keep moving.</p>
        </template>
      </div>
      <span class="art-foot">Kairo AI · Autonomous workflows · Secure by design</span>
    </section>

    <section class="auth-panel">
      <form class="auth-form" @submit.prevent="submit">
        <div class="brand">
          <BrandMark />
          <span>KAIRO</span>
        </div>
        <h2>{{ isRegister ? 'Create your Kairo account' : isOtpStep ? 'Enter verification code' : isForgotPasswordStep ? 'Choose a new password' : isForgot ? 'Forgot your password?' : isReset ? 'Choose a new password' : 'Welcome back' }}</h2>
        <p class="lead">
          {{ isRegister
            ? 'Start building, verifying, and shipping with AI.'
            : isOtpStep
              ? 'Enter the 6-character code sent to your email address.'
              : isForgotPasswordStep
                ? 'Create a new password with at least 8 characters, including uppercase, lowercase, number, and symbol.'
            : isForgot
              ? 'Enter your email and we will send a verification code if an account exists.'
              : isReset
                ? 'Create a new password with at least 8 characters, including uppercase, lowercase, number, and symbol.'
                : 'Sign in to your Kairo workspace to continue building, verifying, and shipping reliable software workflows.' }}
        </p>

        <div v-if="(formError || auth.authError) && countdownSeconds > 0" class="auth-error countdown-box">
          <IconClock :size="15" class="countdown-icon" />
          <span>Too many authentication attempts. Please try again in <strong>{{ formatCountdown(countdownSeconds) }}</strong>.</span>
        </div>
        <div v-else-if="formError || auth.authError" class="auth-error">
          {{ formError || auth.authError }}
        </div>
        <div v-if="verificationMessage" class="auth-success">
          {{ verificationMessage }}
        </div>

        <div v-if="passwordResetCompleted" class="reset-complete">
          <div class="auth-success">{{ verificationMessage }}</div>
          <RouterLink class="auth-submit reset-link-button" to="/login">Back to sign in</RouterLink>
        </div>

        <template v-else-if="!registered">
          <div v-if="isRegister" class="field">
            <label for="name">Full name</label>
            <input id="name" v-model="fullName" required autocomplete="name" placeholder="Alex Rivers" />
          </div>

          <div v-if="isRegister" class="field" style="margin-top: 15px">
            <label for="phone">Phone number</label>
            <input id="phone" v-model="phoneNumber" type="tel" autocomplete="tel" placeholder="+85512345678" />
          </div>

          <div v-if="isRegister" class="field" style="margin-top: 15px">
            <label for="gender">Gender</label>
            <select id="gender" v-model="gender" autocomplete="sex">
              <option value="">Prefer not to say</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div v-if="!isReset && !isOtpStep && !isForgotPasswordStep" class="field" :style="{ marginTop: isRegister ? '15px' : '0' }">
            <label for="email">Email address</label>
            <input
              id="email"
              v-model="email"
              required
              type="email"
              autocomplete="email"
              placeholder="you@example.com"
              :aria-invalid="Boolean(emailError)"
              aria-describedby="email-error"
              :class="{ 'input-invalid': emailError }"
            />
            <small v-if="emailError" id="email-error" class="field-error">{{ emailError }}</small>
          </div>

          <div v-if="isOtpStep" class="otp-email-note">
            Code sent to <strong>{{ email }}</strong>
          </div>

          <div v-if="isOtpStep" class="field" style="margin-top: 15px">
            <label for="otp">Verification code</label>
            <input
              id="otp"
              v-model="otp"
              required
              inputmode="text"
              autocomplete="one-time-code"
              maxlength="6"
              placeholder="ABC123"
              :aria-invalid="Boolean(otpError)"
              aria-describedby="otp-error"
              :class="{ 'input-invalid': otpError }"
            />
            <small v-if="otpError" id="otp-error" class="field-error">{{ otpError }}</small>
          </div>

          <div v-if="!isForgot || isForgotPasswordStep" class="field" style="margin-top: 15px">
            <label for="password">{{ isReset ? 'New password' : 'Password' }}</label>
            <div class="password-input">
              <input
                id="password"
                v-model="password"
                required
                :type="showPassword ? 'text' : 'password'"
                :autocomplete="isRegister || isReset ? 'new-password' : 'current-password'"
                placeholder="••••••••"
                :aria-invalid="Boolean(passwordError)"
                aria-describedby="password-error"
                :class="{ 'input-invalid': passwordError }"
              />
              <button type="button" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
                {{ showPassword ? 'Hide' : 'Show' }}
              </button>
            </div>
            <small v-if="passwordError" id="password-error" class="field-error">{{ passwordError }}</small>
          </div>

          <div v-if="isRegister || isReset || isForgotPasswordStep" class="field" style="margin-top: 15px">
            <label for="confirm">Confirm password</label>
            <input
              id="confirm"
              v-model="confirmPassword"
              required
              type="password"
              autocomplete="new-password"
              placeholder="••••••••"
              :aria-invalid="Boolean(confirmPasswordError)"
              aria-describedby="confirm-password-error"
              :class="{ 'input-invalid': confirmPasswordError }"
            />
            <small v-if="confirmPasswordError" id="confirm-password-error" class="field-error">{{ confirmPasswordError }}</small>
          </div>

          <div v-if="isOtpStep" class="otp-actions">
            <button class="text-btn" type="button" :disabled="isSubmitting" @click="useDifferentEmail">Use a different email</button>
            <button class="text-btn" type="button" :disabled="isSubmitting" @click="requestOtp">Resend code</button>
          </div>

          <div v-if="!isRegister && !isForgot && !isReset" class="forgot-link-row">
            <RouterLink class="forgot-link" to="/forgot-password">Forgot password?</RouterLink>
          </div>

          <button class="auth-submit" type="submit" :disabled="auth.loading || isSubmitting || countdownSeconds > 0">
            {{ auth.loading || isSubmitting ? 'Please wait…' : (countdownSeconds > 0 ? `Try again in ${formatCountdown(countdownSeconds)}` : (isRegister ? 'Create account' : isOtpStep ? 'Verify code' : isForgotPasswordStep ? 'Reset password' : isForgot ? 'Send verification code' : isReset ? 'Reset password' : 'Sign in')) }}
          </button>
        </template>

        <template v-else>
          <div class="field">
            <label for="verify-token">Verification token</label>
            <input id="verify-token" v-model="verificationToken" placeholder="Paste the token from your email" />
          </div>
          <div class="form-actions">
            <button class="secondary-btn" type="button" @click="resend">Resend email</button>
            <button class="primary-btn" type="button" @click="verify">Verify email</button>
          </div>
        </template>

        <div v-if="!isPasswordRecovery && !registered" class="oauth-divider">
          <span>or continue with</span>
        </div>
        <a v-if="!isPasswordRecovery && !registered" class="oauth-button" :href="`${apiBaseUrl}/developer/auth/google`">
          <span class="google-mark" aria-hidden="true">G</span>
          Continue with Google
        </a>
        <a v-if="!isPasswordRecovery && !registered" class="oauth-button" :href="`${apiBaseUrl}/developer/auth/github`">
          <span class="github-mark" aria-hidden="true">GH</span>
          Continue with GitHub
        </a>

        <p class="auth-switch">
          {{ isRegister || isPasswordRecovery ? 'Already have an account?' : 'New to KAIRO?' }}
          <RouterLink :to="isRegister || isPasswordRecovery ? '/login' : '/register'">
            {{ isRegister || isPasswordRecovery ? 'Sign in' : 'Create an account' }}
          </RouterLink>
        </p>
      </form>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { IconClock } from '@tabler/icons-vue'
import BrandMark from '@/components/branding/BrandMark.vue'
import { isInternalRedirect } from '@/app/router'
import { api, apiBaseUrl, ApiError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({
  mode: { type: String, default: 'login' },
})

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const accountType = ref('DEVELOPER')
const email = ref('')
const password = ref('')
const fullName = ref('')
const phoneNumber = ref('')
const gender = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const verificationToken = ref('')
const registered = ref(false)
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
const passwordResetCompleted = ref(false)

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
})

const isRegister = computed(() => props.mode === 'register')
const isForgot = computed(() => props.mode === 'forgot')
const isReset = computed(() => props.mode === 'reset')
const isOtpStep = computed(() => isForgot.value && recoveryStep.value === 'otp')
const isForgotPasswordStep = computed(() => isForgot.value && recoveryStep.value === 'password')
const isPasswordRecovery = computed(() => isForgot.value || isReset.value)
const resetToken = computed(() => String(route.query.token || route.query.reset_token || '').trim())

const passwordPolicy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,128}$/

const validatePasswordField = () => {
  if (!isRegister.value && !isReset.value) return true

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

  if (isRegister.value || isReset.value || isForgotPasswordStep.value) validatePasswordField()

  if ((isRegister.value || isReset.value || isForgotPasswordStep.value) && password.value !== confirmPassword.value) {
    confirmPasswordError.value = 'Passwords do not match.'
  }

  if (isOtpStep.value && !/^[A-Za-z0-9]{6}$/.test(otp.value.trim())) {
    otpError.value = 'Enter the 6-character verification code.'
  }

  return !emailError.value && !passwordError.value && !confirmPasswordError.value && !otpError.value
}

const requestOtp = async () => {
  email.value = email.value.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
    emailError.value = 'Please enter a valid email address.'
    return
  }

  formError.value = ''
  verificationMessage.value = ''
  isSubmitting.value = true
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

  if (isRegister.value) {
    try {
      await auth.register({
        full_name: fullName.value,
        email: email.value,
        password: password.value,
        phone_number: phoneNumber.value || null,
        gender: gender.value || null,
      })
      registered.value = true
      verificationMessage.value = 'Account created. Check your email for the verification link, then sign in.'
    } catch (error) {
      if (error?.status === 429 || error?.code === 'AUTH_RATE_LIMITED' || error?.retryAfter) {
        startCountdown(error.retryAfter || parseSecondsFromText(error.message) || 900)
      }
      formError.value = error instanceof ApiError ? error.message : 'Registration failed.'
    }
    return
  }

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

  try {
    await auth.login({
      email: email.value,
      password: password.value,
      accountType: accountType.value,
    })
    const redirect = String(route.query.redirect || '')
    router.replace(isInternalRedirect(redirect) ? redirect : { name: 'chat' })
  } catch (error) {
    if (error?.status === 429 || error?.code === 'AUTH_RATE_LIMITED' || error?.retryAfter) {
      startCountdown(error.retryAfter || parseSecondsFromText(error.message) || 900)
    }
    formError.value = error instanceof ApiError ? error.message : 'Login failed.'
  }
}

const verify = async () => {
  formError.value = ''
  try {
    await api.verifyEmail(verificationToken.value.trim())
    verificationMessage.value = 'Email verified. You can sign in now.'
    registered.value = false
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Verification failed.'
  }
}

const resend = async () => {
  formError.value = ''
  try {
    await api.resendVerification(email.value)
    verificationMessage.value = 'A new verification link has been sent.'
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Unable to resend verification email.'
  }
}
</script>

<style scoped>
.auth-art em {
  color: #c4b5fd;
  font-style: normal;
}

.auth-panel .field {
  margin-top: 0;
}

.forgot-link-row {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.forgot-link {
  color: #4f46e5;
  font-size: 12px;
  font-weight: 650;
  text-decoration: none;
}

.forgot-link:hover {
  text-decoration: underline;
}

.reset-complete {
  display: grid;
  gap: 14px;
}

.reset-link-button {
  display: block;
  text-align: center;
  text-decoration: none;
}

.oauth-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 22px 0 14px;
  color: #94a3b8;
  font-size: 12px;
}

.oauth-divider::before,
.oauth-divider::after {
  content: '';
  height: 1px;
  flex: 1;
  background: #e2e8f0;
}

.oauth-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 44px;
  border: 1px solid #d7dce5;
  border-radius: 10px;
  color: #1f2937;
  background: #fff;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}

.oauth-button:hover {
  border-color: #a5b4fc;
  box-shadow: 0 8px 20px rgba(79, 70, 229, 0.12);
  transform: translateY(-1px);
}

.google-mark {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border: 1px solid #d1d5db;
  border-radius: 50%;
  color: #4285f4;
  font-family: Arial, sans-serif;
  font-size: 15px;
  font-weight: 800;
}

.github-mark {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  background: #111827;
  font-family: Arial, sans-serif;
  font-size: 8px;
  font-weight: 800;
  letter-spacing: -0.4px;
}

.otp-email-note {
  margin-top: 15px;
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

.text-btn {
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
  border: 1px solid #e7e9ef;
  border-radius: 10px;
  background: #fbfcfd;
}

.password-input:focus-within {
  border-color: #818cf8;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12);
}

.password-input input {
  min-width: 0;
  flex: 1;
  border: 0;
  background: transparent;
}

.password-input input:focus {
  box-shadow: none;
}

.password-input button {
  padding: 10px 12px;
  color: #4f46e5;
  background: transparent;
  font-size: 11px;
  font-weight: 750;
}

.auth-form input.input-invalid {
  border-color: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.08);
}

.field-error {
  display: block;
  margin-top: 5px;
  color: #dc2626;
  font-size: 11px;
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

.auth-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
</style>
