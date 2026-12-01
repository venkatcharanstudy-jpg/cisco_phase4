import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../useAuth";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    try {
      const result = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      login(result);
      navigate("/");
    } catch (error) {
      setMessageType("danger");
      setMessage(error.message);
    }
  }

  return (
    <main className="container auth-page">
      <div className="row auth-layout">
        <aside className="col-lg-5 auth-visual auth-visual-login">
          <div className="auth-visual-copy">
            <p>GOOD FOOD, GOOD MOOD</p>
            <h2>Come hungry.<br />Leave happy.</h2>
            <span>Your favorites are just a few clicks away.</span>
          </div>
        </aside>
        <section className="col-lg-7 auth-form-panel">
          <div className="auth-form-wrap">
            <p className="section-kicker">WELCOME BACK</p>
            <h1>Login to GoodFood</h1>
            <p className="auth-subtitle">Sign in to pick up where your cravings left off.</p>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label" htmlFor="login-email">Email address</label>
                <input className="form-control form-control-lg" id="login-email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
              </div>
              <div className="mb-4">
                <label className="form-label" htmlFor="login-password">Password</label>
                <input className="form-control form-control-lg" id="login-password" name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required />
              </div>
              <button className="btn btn-danger btn-lg w-100" type="submit">Login</button>
            </form>
            {message && <p className={`alert alert-${messageType} mt-3 mb-0`} role="status">{message}</p>}
            <p className="auth-switch">New to GoodFood? <Link to="/signup">Create an account</Link></p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Login;