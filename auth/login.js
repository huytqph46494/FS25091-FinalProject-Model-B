document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const messageDiv = document.getElementById("message");

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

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
    }

    if (hasError) return;

    messageDiv.className = "message info";
    messageDiv.innerHTML = "Đang xử lý...";
    loginForm.querySelector("button").disabled = true;

    const result = await authManager.login(email, password);

    loginForm.querySelector("button").disabled = false;

    if (result.success) {
      messageDiv.className = "message success";
      messageDiv.innerHTML = "✓ " + result.message;
      setTimeout(() => {
        window.location.href = "../index.html";
      }, 1000);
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
