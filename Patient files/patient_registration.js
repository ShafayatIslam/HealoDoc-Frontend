const steps = [...document.querySelectorAll(".step")];
const progressFill = document.getElementById("progressFill");
const stepCount = document.getElementById("stepCount");
const toast = document.getElementById("toast");

const patient = {};
let currentStep = 1;
let verificationCode = null;
let verifiedEmail = null;
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function goToStep(step) {
  currentStep = step;
  steps.forEach(section => section.classList.toggle("active", section.dataset.step === String(step)));
  progressFill.style.width = `${step === "success" ? 100 : (Number(step) / 3) * 100}%`;
  stepCount.innerHTML = step === "success" ? 'COMPLETE <span>/ 03</span>' : `STEP 0${step} <span>/ 03</span>`;
  document.querySelector(".form-bottom").style.display = step === "success" ? "none" : "block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setError(input, message) {
  input.classList.toggle("invalid", Boolean(message));
  const field = input.closest(".field");
  const error = field?.querySelector(".error");
  if (error) error.textContent = message || "";
}

function validateRequired(input, message) {
  const value = input.value.trim();
  setError(input, value ? "" : message);
  return Boolean(value);
}

// Profile photo preview (optional)
const profilePicture = document.getElementById("profilePicture");
profilePicture.addEventListener("change", () => {
  const file = profilePicture.files[0];
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    profilePicture.value = "";
    showToast("Please choose a JPG, PNG, or WEBP image.");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    profilePicture.value = "";
    showToast("Please choose an image smaller than 5 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onload = event => {
    const preview = document.getElementById("avatarPreview");
    preview.src = event.target.result;
    preview.hidden = false;
    document.getElementById("avatarPlaceholder").hidden = true;
    patient.photoDataUrl = event.target.result;
  };
  reader.readAsDataURL(file);
});

// Step 1
document.getElementById("personalForm").addEventListener("submit", event => {
  event.preventDefault();
  const username = document.getElementById("username");
  const fullName = document.getElementById("fullName");
  const dob = document.getElementById("dob");
  const bloodGroup = document.getElementById("bloodGroup");
  const gender = document.getElementById("gender");

  let valid = true;
  valid = validateRequired(username, "Please enter a username.") && valid;
  if (username.value.trim() && username.value.trim().length < 3) {
    setError(username, "Username must be at least 3 characters."); valid = false;
  }
  valid = validateRequired(fullName, "Please enter your full name.") && valid;
  valid = validateRequired(dob, "Please select your date of birth.") && valid;
  if (dob.value && new Date(`${dob.value}T00:00:00`) > new Date()) {
    setError(dob, "Date of birth cannot be in the future."); valid = false;
  }
  valid = validateRequired(bloodGroup, "Please select your blood group.") && valid;
  valid = validateRequired(gender, "Please select your gender.") && valid;
  if (!valid) return;

  Object.assign(patient, {
    username: username.value.trim(),
    fullName: fullName.value.trim(),
    dob: dob.value,
    bloodGroup: bloodGroup.value,
    gender: gender.value
  });
  goToStep(2);
});

// Clear field errors while typing
document.querySelectorAll(".field input, .field select").forEach(input => {
  input.addEventListener("input", () => {
    if (input.classList.contains("invalid") && input.value.trim()) setError(input, "");
  });
  input.addEventListener("change", () => {
    if (input.classList.contains("invalid") && input.value.trim()) setError(input, "");
  });
});

// Step 2: demo-only OTP generation. Replace with server-side email delivery.
document.getElementById("sendCode").addEventListener("click", () => {
  const email = document.getElementById("email");
  const emailValue = email.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
    setError(email, "Enter a valid email address first.");
    email.focus();
    return;
  }
  setError(email, "");
  verificationCode = String(Math.floor(100000 + Math.random() * 900000));
  console.log(verificationCode);
  verifiedEmail = emailValue;
  document.getElementById("otpHint").textContent = `A demo verification code has been generated for ${emailValue}.`;
  const notice = document.getElementById("demoNotice");
  notice.hidden = false;
  notice.innerHTML = `<strong>Demo mode:</strong> Your test verification code is <strong>${verificationCode}</strong>. In production, send this code from your backend and never display it on this page.`;
  showToast("Demo verification code generated.");
});

document.getElementById("emailForm").addEventListener("submit", event => {
  event.preventDefault();
  const email = document.getElementById("email");
  const otp = document.getElementById("otp");
  const emailValue = email.value.trim();
  let valid = true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
    setError(email, "Please enter a valid email address."); valid = false;
  } else setError(email, "");
  if (!verificationCode || verifiedEmail !== emailValue) {
    setError(otp, "Please send a new verification code for this email."); valid = false;
  } else if (otp.value.trim() !== verificationCode) {
    setError(otp, "That code is incorrect. Please try again."); valid = false;
  } else setError(otp, "");
  if (!valid) return;
  patient.email = emailValue;
  patient.emailVerified = true;
  verificationCode = null;
  goToStep(3);
});

// Password strength
const passwordInput = document.getElementById("password");
const strengthFill = document.getElementById("strengthFill");
const strengthText = document.getElementById("strengthText");
const rules = {
  length: value => value.length >= 8,
  upper: value => /[A-Z]/.test(value),
  lower: value => /[a-z]/.test(value),
  number: value => /\d/.test(value),
  symbol: value => /[^A-Za-z0-9]/.test(value)
};

function updateStrength() {
  const value = passwordInput.value;
  let score = 0;
  Object.entries(rules).forEach(([name, test]) => {
    const passed = test(value);
    if (passed) score++;
    document.querySelector(`[data-rule="${name}"]`).classList.toggle("met", passed);
  });
  const labels = ["Not set", "Very weak", "Weak", "Fair", "Good", "Strong"];
  const colors = ["#e9eff2", "#d94a57", "#e58b45", "#e5b74b", "#38a88a", "#159b78"];
  strengthFill.style.width = `${score * 20}%`;
  strengthFill.style.background = colors[score];
  strengthText.textContent = labels[score];
  strengthText.style.color = score >= 4 ? "#159b78" : "#8b9aa4";
  return score;
}
passwordInput.addEventListener("input", updateStrength);

document.querySelectorAll(".show-password").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.toggle);
    const showing = input.type === "text";
    input.type = showing ? "password" : "text";
    button.textContent = showing ? "Show" : "Hide";
  });
});

// Step 3
document.getElementById("passwordForm").addEventListener("submit", event => {
  event.preventDefault();
  const confirm = document.getElementById("confirmPassword");
  const password = passwordInput.value;
  const score = updateStrength();
  let valid = true;

  if (score !== 5) {
    setError(passwordInput, "Please meet all five password requirements.");
    valid = false;
  } else setError(passwordInput, "");

  if (!confirm.value) {
    setError(confirm, "Please confirm your password."); valid = false;
  } else if (confirm.value !== password) {
    setError(confirm, "Passwords do not match."); valid = false;
  } else setError(confirm, "");

  if (!valid) return;

  // Demo only: do not store plaintext passwords in browser storage or expose them.
  patient.registrationComplete = true;
  document.getElementById("successSummary").innerHTML =
    `<strong>${escapeHtml(patient.fullName)}</strong><br>` +
    `${escapeHtml(patient.email)}<br>` +
    `Username: ${escapeHtml(patient.username)}`;
  goToStep("success");
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

// Navigation
document.querySelectorAll("[data-back]").forEach(button => {
  button.addEventListener("click", () => goToStep(Number(button.dataset.back)));
});
document.getElementById("startOver").addEventListener("click", () => window.location.reload());
document.getElementById("signInLink").addEventListener("click", event => {
  event.preventDefault();
  showToast("Connect this link to your HealoDoc sign-in page.");
});

// Limit date of birth to today or earlier.
document.getElementById("dob").max = new Date().toISOString().split("T")[0];
