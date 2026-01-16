document.addEventListener("DOMContentLoaded", () => {
  const registerForm = document.getElementById("registerForm");
  const messageDiv = document.getElementById("message");

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    clearErrors();
    messageDiv.innerHTML = "";

    let hasError = false;

    if (!email) {
      showError("emailError", "Email không được để trống");
      hasError = true;
    }

    if (!password) {
      showError("passwordError", "Mật khẩu không được để trống");
      hasError = true;
    } else if (password.length < 6) {
      showError("passwordError", "Mật khẩu phải có ít nhất 6 ký tự");
      hasError = true;
    }

    if (!confirmPassword) {
      showError("confirmPasswordError", "Vui lòng xác nhận mật khẩu");
      hasError = true;
    } else if (password !== confirmPassword) {
      showError("confirmPasswordError", "Mật khẩu xác nhận không khớp");
      hasError = true;
    }

    if (hasError) return;

    messageDiv.className = "message info";
    messageDiv.innerHTML = "⏳ Đang xử lý...";
    registerForm.querySelector("button").disabled = true;

    const result = await authManager.register(email, password);

    registerForm.querySelector("button").disabled = false;

    if (result.success) {
      messageDiv.className = "message success";
      messageDiv.innerHTML = "✓ " + result.message;
      registerForm.reset();
      setTimeout(() => {
        window.location.href = "login.html";
      }, 1500);
    } else {
      messageDiv.className = "message error";
      messageDiv.innerHTML = "✗ " + result.message;
    }
  });

  function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    errorElement.textContent = message;
  }

  function clearErrors() {
    document.querySelectorAll(".error-message").forEach((el) => {
      el.textContent = "";
    });
  }
});
