let API_BASE_URL = "https://api-class-o1lo.onrender.com/api/huytq";

class AuthManager {
  constructor() {}

  async register(email, password) {
    if (!this.validateEmail(email)) {
      return { success: false, message: "Email không hợp lệ" };
    }

    if (password.length < 6) {
      return { success: false, message: "Mật khẩu phải có ít nhất 6 ký tự" };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || "Đăng ký thất bại",
        };
      }

      return {
        success: true,
        message: "Đăng ký thành công",
        user: result.data,
      };
    } catch (error) {
      console.error("Register Error:", error);
      return { success: false, message: "Lỗi kết nối đến server" };
    }
  }

  //   async login(email, password) {
  //     try {
  //       const response = await fetch(`${API_BASE_URL}/auth/login`, {
  //         method: "POST",
  //         headers: {
  //           "Content-Type": "application/json",
  //         },
  //         body: JSON.stringify({ email, password }),
  //       });

  //       const result = await response.json();

  //       if (!response.ok) {
  //         return {
  //           success: false,
  //           message: result.message || "Email hoặc mật khẩu không chính xác",
  //         };
  //       }

  //       // Store token and user info
  //       localStorage.setItem("authToken", result.token);
  //       const user = {
  //         id: result.data.id,
  //         email: result.data.email,
  //       };
  //       localStorage.setItem("currentUser", JSON.stringify(user));

  //       return {
  //         success: true,
  //         message: "Đăng nhập thành công",
  //         user,
  //       };
  //     } catch (error) {
  //       console.error("Login Error:", error);
  //       return { success: false, message: "Lỗi kết nối đến server" };
  //     }
  //   }
  async login(email, password) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: result.message || "Email hoặc mật khẩu không chính xác",
        };
      }

      localStorage.setItem("authToken", result.data.accessToken);

      const user = {
        id: result.data.id,
        email: result.data.email,
      };
      localStorage.setItem("currentUser", JSON.stringify(user));

      return {
        success: true,
        message: "Đăng nhập thành công",
        user,
      };
    } catch (error) {
      console.error("Login Error:", error);
      return { success: false, message: "Lỗi kết nối đến server" };
    }
  }

  logout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("currentUser");
  }

  getCurrentUser() {
    const user = localStorage.getItem("currentUser");
    return user ? JSON.parse(user) : null;
  }

  isLoggedIn() {
    return !!localStorage.getItem("authToken") && !!this.getCurrentUser();
  }

  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

const authManager = new AuthManager();
