import { useState } from "react";
import { AuthContext } from "./authStore";

function readAuth() {
  try {
    const token = localStorage.getItem("goodfood-token");
    const user = JSON.parse(localStorage.getItem("goodfood-user") || "null");
    if (token && user) return { token, user };
  } catch {
    localStorage.removeItem("goodfood-token");
    localStorage.removeItem("goodfood-user");
  }

  localStorage.removeItem("goodfood-token");
  localStorage.removeItem("goodfood-user");
  return { token: "", user: null };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readAuth);

  function login(session) {
    localStorage.setItem("goodfood-token", session.token);
    localStorage.setItem("goodfood-user", JSON.stringify(session.user));
    setAuth({ token: session.token, user: session.user });
  }

  function logout() {
    localStorage.removeItem("goodfood-token");
    localStorage.removeItem("goodfood-user");
    setAuth({ token: "", user: null });
  }

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}