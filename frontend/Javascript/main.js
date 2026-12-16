/* MediBook — shared: theme switch, modal, login/register validation, helpers */

const page = location.pathname.split("/").pop() || "index.html";
const isDarkPage = page.includes("-dark");

function darkName(name) {
  if (name === "index.html") return "home-dark.html";
  return name.replace(".html", "-dark.html");
}
function lightName(name) {
  if (name === "home-dark.html") return "index.html";
  return name.replace("-dark.html", ".html");
}

const saved = localStorage.getItem("theme");
if (saved === "dark" && !isDarkPage)
  location.replace(darkName(page) + location.search + location.hash);
if (saved === "light" && isDarkPage)
  location.replace(lightName(page) + location.search + location.hash);
document.querySelectorAll("a[href]").forEach((a) => {
  const href = a.getAttribute("href");
  if (
    !href ||
    href.startsWith("#") ||
    /^(https?:|mailto:|tel:|javascript:)/i.test(href)
  )
    return;
  const m = href.match(/^([^?#]*)([?#].*)?$/);
  const path = m[1];
  const rest = m[2] || "";
  const file = path.split("/").pop();
  if (!file.endsWith(".html")) return;
  const dir = path.slice(0, path.length - file.length);
  const light = lightName(file);
  a.setAttribute("href", dir + (isDarkPage ? darkName(light) : light) + rest);
});
document.querySelectorAll("form[action$='.html']").forEach((f) => {
  const action = f.getAttribute("action");
  const light = lightName(action);
  f.setAttribute("action", isDarkPage ? darkName(light) : light);
});
window.addEventListener("DOMContentLoaded", () => {
  const btn = document.createElement("button");
  btn.textContent = isDarkPage ? "☀️" : "🌙";
  btn.style.cssText = "position:fixed;bottom:20px;right:20px;z-index:999;";
  btn.style.color = "#000";
  document.body.appendChild(btn);
  btn.addEventListener("click", () => {
    localStorage.setItem("theme", isDarkPage ? "light" : "dark");
    location.href =
      (isDarkPage ? lightName(page) : darkName(page)) +
      location.search +
      location.hash;
  });
});

/* ---------- Shared helpers used by pages.js ---------- */
window.MB = {
  dark: isDarkPage,
  // "find-doctor.html" -> "find-doctor-dark.html" on dark pages
  link(file) {
    const m = file.match(/^([^?#]*)(.*)$/);
    return (isDarkPage ? darkName(m[1]) : m[1]) + m[2];
  },
  esc(text) {
    const d = document.createElement("div");
    d.textContent = text == null ? "" : String(text);
    return d.innerHTML;
  },
  async api(url, options) {
    const opts = Object.assign({ headers: {} }, options);
    if (opts.body && typeof opts.body !== "string") {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }
    let res;
    try {
      res = await fetch(url, opts);
    } catch (e) {
      throw new Error("Cannot reach the server. Is the backend running?");
    }
    let data = null;
    try {
      data = await res.json();
    } catch (e) {}
    if (!res.ok) {
      const err = new Error((data && data.message) || "Request failed (" + res.status + ")");
      err.status = res.status;
      throw err;
    }
    return data;
  },
  formatDate(iso) {
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso || "";
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  },
  formatTime(t) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(t || "");
    if (!m) return t || "";
    const h = Number(m[1]);
    return String(h % 12 || 12).padStart(2, "0") + ":" + m[2] + (h >= 12 ? " PM" : " AM");
  },
  openModal: (o) => openModal(o),
};

function openModal(options) {
  const opts = Object.assign(
    {
      type: "warning",
      title: "",
      message: "",
      confirmText: "OK",
      cancelText: null,
    },
    options,
  );

  if (!document.getElementById("mb-modal-style")) {
    const style = document.createElement("style");
    style.id = "mb-modal-style";
    style.textContent = `
      .mb-modal-overlay {
        position: fixed; inset: 0; z-index: 2000;
        display: flex; align-items: center; justify-content: center;
        padding: 16px;
        background: rgba(10, 20, 35, .55);
        backdrop-filter: blur(3px);
        animation: mb-fade .18s ease-out;
      }
      .mb-modal {
        width: min(420px, 100%);
        padding: 32px 28px 24px;
        border-radius: 20px;
        border: 1px solid var(--line, #d6e6f1);
        background: var(--surface, #fff);
        color: var(--text, #1d2b3a);
        text-align: center;
        box-shadow: 0 24px 60px rgba(0, 0, 0, .35);
        animation: mb-pop .2s ease-out;
        font-family: var(--sans, "Segoe UI", system-ui, sans-serif);
      }
      .mb-modal-icon {
        width: 64px; height: 64px; margin: 0 auto 16px;
        display: flex; align-items: center; justify-content: center;
        border-radius: 50%;
        font-size: 30px; font-weight: 700;
      }
      .mb-modal-icon.warning { background: rgba(220, 38, 38, .12); color: #dc2626; }
      .mb-modal-icon.success { background: rgba(22, 163, 74, .14); color: #16a34a; }
      .mb-modal h3 {
        margin: 0 0 8px;
        font: 700 21px var(--sans, "Segoe UI", system-ui, sans-serif);
        color: var(--ink, #0d2b4e);
      }
      .mb-modal p {
        margin: 0 0 24px;
        line-height: 1.6;
        color: var(--muted, #51647a);
      }
      .mb-modal-actions { display: flex; gap: 12px; }
      .mb-modal-actions button {
        flex: 1; height: 46px;
        border-radius: 12px;
        font: 600 15px var(--sans, "Segoe UI", system-ui, sans-serif);
        cursor: pointer;
        white-space: nowrap;
        transition: transform .1s, filter .15s;
      }
      .mb-modal-actions button:hover { filter: brightness(1.08); }
      .mb-modal-actions button:active { transform: scale(.97); }
      .mb-modal-actions button:focus-visible { outline: 3px solid rgba(21, 151, 191, .55); outline-offset: 2px; }
      .mb-btn-cancel {
        background: transparent;
        color: var(--ink, #0d2b4e);
        border: 1px solid var(--line, #d6e6f1);
      }
      .mb-btn-confirm.warning { background: #dc2626; color: #fff; border: 1px solid #dc2626; }
      .mb-btn-confirm.success {
        background: var(--primary, #0b7a9e);
        color: var(--on-primary, #fff);
        border: 1px solid var(--primary, #0b7a9e);
      }
      @keyframes mb-fade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes mb-pop { from { opacity: 0; transform: translateY(10px) scale(.95); } to { opacity: 1; transform: none; } }
    `;
    document.head.appendChild(style);
  }

  return new Promise((resolve) => {
    const previousFocus = document.activeElement;

    const overlay = document.createElement("div");
    overlay.className = "mb-modal-overlay";
    overlay.innerHTML =
      '<div class="mb-modal" role="dialog" aria-modal="true" aria-labelledby="mb-modal-title">' +
      '<div class="mb-modal-icon ' +
      opts.type +
      '">' +
      (opts.type === "success" ? "✓" : "!") +
      "</div>" +
      '<h3 id="mb-modal-title"></h3>' +
      "<p></p>" +
      '<div class="mb-modal-actions">' +
      (opts.cancelText
        ? '<button type="button" class="mb-btn-cancel"></button>'
        : "") +
      '<button type="button" class="mb-btn-confirm ' +
      opts.type +
      '"></button>' +
      "</div></div>";

    overlay.querySelector("h3").textContent = opts.title;
    overlay.querySelector("p").textContent = opts.message;
    const confirmBtn = overlay.querySelector(".mb-btn-confirm");
    const cancelBtn = overlay.querySelector(".mb-btn-cancel");
    confirmBtn.textContent = opts.confirmText;
    if (cancelBtn) cancelBtn.textContent = opts.cancelText;

    function close(result) {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
      if (previousFocus && previousFocus.focus) previousFocus.focus();
      resolve(result);
    }

    function onKey(e) {
      if (e.key === "Escape") {
        close(!cancelBtn);
      } else if (e.key === "Tab") {
        const buttons = Array.from(overlay.querySelectorAll("button"));
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    confirmBtn.addEventListener("click", () => close(true));
    if (cancelBtn) cancelBtn.addEventListener("click", () => close(false));
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close(!cancelBtn);
    });
    document.addEventListener("keydown", onKey);

    document.body.appendChild(overlay);
    (cancelBtn || confirmBtn).focus();
  });
}


(function () {
  if (!location.pathname.split("/").pop().startsWith("login-register")) return;

  const dark = location.pathname.includes("-dark");
  const homePage = dark ? "home-dark.html" : "index.html";

  const forms = document.querySelectorAll("main form");
  const loginForm = forms[0];
  const registerForm = forms[1];
  if (!loginForm || !registerForm) return;

  loginForm.noValidate = true;
  registerForm.noValidate = true;

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function field(form, name) {
    return form.querySelector("[name='" + name + "']");
  }

  function showError(input, message) {
    clearError(input);
    const label = input.closest("label");
    const msg = document.createElement("small");
    msg.className = "field-error";
    msg.textContent = message;
    msg.style.cssText =
      "display:block;color:#dc2626;font-size:13px;margin:4px 0 8px;";
    label.insertAdjacentElement("afterend", msg);
    input.style.borderColor = "#dc2626";
    input.setAttribute("aria-invalid", "true");
  }

  function clearError(input) {
    const label = input.closest("label");
    const next = label.nextElementSibling;
    if (next && next.classList.contains("field-error")) next.remove();
    input.style.borderColor = "";
    input.removeAttribute("aria-invalid");
  }

  [loginForm, registerForm].forEach((form) => {
    form.addEventListener("input", (e) => clearError(e.target));
    form.addEventListener("change", (e) => clearError(e.target));
  });

  function runChecks(checks) {
    let firstBad = null;
    checks.forEach(([input, message]) => {
      if (message) {
        showError(input, message);
        if (!firstBad) firstBad = input;
      }
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  function emailError(value) {
    if (!value) return "Email is required.";
    if (!EMAIL_RE.test(value)) return "Please enter a valid email address.";
    return "";
  }

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = field(loginForm, "email");
    const password = field(loginForm, "password");

    const ok = runChecks([
      [email, emailError(email.value.trim())],
      [password, password.value ? "" : "Password is required."],
    ]);
    if (!ok) return;

    location.href = homePage;
  });

  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fullname = field(registerForm, "fullname");
    const email = field(registerForm, "register_email");
    const phone = field(registerForm, "phone");
    const password = field(registerForm, "register_password");
    const confirm = field(registerForm, "confirm_password");
    const terms = field(registerForm, "terms");

    const name = fullname.value.trim();
    let nameMsg = "";
    if (!name) nameMsg = "Full name is required.";
    else if (name.length < 3) nameMsg = "Name must be at least 3 characters.";
    else if (/\d/.test(name)) nameMsg = "Name can't contain numbers.";

    const phoneValue = phone.value.replace(/[\s-]/g, "");
    const phoneMsg =
      phoneValue && !/^\+?\d{10,15}$/.test(phoneValue)
        ? "Enter a valid phone number (10–15 digits)."
        : "";

    const pw = password.value;
    let pwMsg = "";
    if (!pw) pwMsg = "Password is required.";
    else if (pw.length < 8) pwMsg = "Password must be at least 8 characters.";
    else if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw))
      pwMsg = "Password must contain letters and numbers.";

    let confirmMsg = "";
    if (!confirm.value) confirmMsg = "Please confirm your password.";
    else if (confirm.value !== pw) confirmMsg = "Passwords do not match.";

    const ok = runChecks([
      [fullname, nameMsg],
      [email, emailError(email.value.trim())],
      [phone, phoneMsg],
      [password, pwMsg],
      [confirm, confirmMsg],
      [terms, terms.checked ? "" : "You must accept the Terms and Conditions."],
    ]);
    if (!ok) return;

    openModal({
      type: "success",
      title: "Account created",
      message: "Welcome to MediBook, " + name + "! Your account is ready.",
      confirmText: "Continue",
    }).then(() => {
      location.href = homePage;
    });
  });
})();
