import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";

function Signup() {
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const firstName = form.elements.firstName;
    const lastName = form.elements.lastName;
    const mobile = form.elements.mobile;
    const password = form.elements.password;
    const confirmation = form.elements["confirm-password"];
    const mobileDigits = mobile.value.replace(/\D/g, "");
    const mobileFormatIsValid = /^\+?[0-9][0-9 ()-]*$/.test(mobile.value.trim());

    firstName.setCustomValidity(
      firstName.value.trim().length >= 2 ? "" : "Enter at least 2 characters.",
    );
    lastName.setCustomValidity(
      lastName.value.trim().length >= 2 ? "" : "Enter at least 2 characters.",
    );
    mobile.setCustomValidity(
      mobileFormatIsValid && mobileDigits.length >= 7 && mobileDigits.length <= 15
        ? ""
        : "Enter a mobile number with 7 to 15 digits.",
    );
    confirmation.setCustomValidity(
      password.value === confirmation.value ? "" : "Passwords do not match.",
    );

    form.classList.add("was-validated");
    if (!form.checkValidity()) {
      setMessageType("danger");
      setMessage("Please correct the highlighted fields.");
      return;
    }

    try {
      const result = await apiRequest("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          firstName: firstName.value.trim(),
          lastName: lastName.value.trim(),
          email: form.elements.email.value,
          mobile: mobile.value.trim(),
          password: password.value,
        }),
      });
      setMessageType("success");
      setMessage(result.message);
      form.reset();
      form.classList.remove("was-validated");
    } catch (error) {
      setMessageType("danger");
      setMessage(error.message);
    }
  }

  return (
    <main className="container auth-page">
      <div className="row auth-layout">
        <aside className="col-lg-5 auth-visual auth-visual-signup">
          <div className="auth-visual-copy">
            <p>YOUR TABLE IS WAITING</p>
            <h2>Make room<br />for something good.</h2>
            <span>Discover fresh favorites made for sharing.</span>
          </div>
        </aside>
        <section className="col-lg-7 auth-form-panel">
          <div className="auth-form-wrap">
            <p className="section-kicker">JOIN GOODFOOD</p>
            <h1>Create your account</h1>
            <p className="auth-subtitle">A better meal is only a minute away.</p>
            <form className="needs-validation" noValidate onSubmit={handleSubmit}>
              <div className="row g-3 mb-3">
                <div className="col-sm-6">
                  <label className="form-label" htmlFor="signup-first-name">First name</label>
                  <input className="form-control form-control-lg" id="signup-first-name" name="firstName" type="text" placeholder="First name" autoComplete="given-name" minLength={2} maxLength={50} required />
                  <div className="invalid-feedback">Enter a first name with at least 2 characters.</div>
                </div>
                <div className="col-sm-6">
                  <label className="form-label" htmlFor="signup-last-name">Last name</label>
                  <input className="form-control form-control-lg" id="signup-last-name" name="lastName" type="text" placeholder="Last name" autoComplete="family-name" minLength={2} maxLength={50} required />
                  <div className="invalid-feedback">Enter a last name with at least 2 characters.</div>
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="signup-email">Email address</label>
                <input className="form-control form-control-lg" id="signup-email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
                <div className="invalid-feedback">Enter a valid email address.</div>
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="signup-mobile">Mobile number</label>
                <input className="form-control form-control-lg" id="signup-mobile" name="mobile" type="tel" inputMode="tel" placeholder="+1 555 123 4567" autoComplete="tel" maxLength={24} required />
                <div className="invalid-feedback">Enter 7 to 15 digits. You can include a country code.</div>
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="signup-password">Password</label>
                <input className="form-control form-control-lg" id="signup-password" name="password" type="password" placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
                <div className="invalid-feedback">Use at least 8 characters for your password.</div>
              </div>
              <div className="mb-4">
                <label className="form-label" htmlFor="confirm-password">Confirm password</label>
                <input className="form-control form-control-lg" id="confirm-password" name="confirm-password" type="password" placeholder="Enter your password again" autoComplete="new-password" minLength={8} required />
                <div className="invalid-feedback">Enter the same password in both fields.</div>
              </div>
              <button className="btn btn-danger btn-lg w-100" type="submit">Create account</button>
            </form>
            {message && <p className={`alert alert-${messageType} mt-3 mb-0`} role="status">{message}</p>}
            <p className="auth-switch">Already have an account? <Link to="/login">Login</Link></p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Signup;