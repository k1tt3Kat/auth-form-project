(() => {
  function initializePage() {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const snow = document.querySelector("#snow");
    const confetti = document.querySelector("#confetti");
    const snowButton = document.querySelector("#snow-button");
    const activeConfetti = new Set();
    let snowEnabled = !motionPreference.matches;

    function random(min, max) {
      return Math.random() * (max - min) + min;
    }

    function updateSnow() {
      if (snow) {
        snow.hidden = !snowEnabled;
      }

      if (snowButton) {
        snowButton.textContent = snowEnabled ? "Снег: вкл." : "Снег: выкл.";
        snowButton.setAttribute("aria-pressed", String(snowEnabled));
      }
    }

    if (snow) {
      const flakes = document.createDocumentFragment();
      const count = window.innerWidth < 700 ? 90 : 140;

      for (let i = 0; i < count; i++) {
        const flake = document.createElement("span");
        const size = random(2, 7);
        const duration = random(5, 14);

        flake.className = "snowflake";
        flake.style.left = `${random(0, 100)}%`;
        flake.style.width = `${size}px`;
        flake.style.height = `${size}px`;
        flake.style.opacity = String(random(0.35, 0.95));
        flake.style.animationDuration = `${duration}s`;
        flake.style.animationDelay = `${-random(0, duration)}s`;
        flake.style.setProperty("--drift", `${random(-70, 70)}px`);
        flakes.append(flake);
      }

      snow.replaceChildren(flakes);
    }

    updateSnow();

    if (snowButton) {
      snowButton.addEventListener("click", () => {
        snowEnabled = !snowEnabled;
        updateSnow();
      });
    }

    function launchConfetti(bounds) {
      if (!confetti || motionPreference.matches) {
        return;
      }

      const originX = bounds.left + bounds.width / 2;
      const originY = bounds.top + bounds.height / 2;
      const colors = ["#ff4fa3", "#ffd166", "#a9eaff", "#ffffff", "#c89bff", "#94f0d0"];
      const count = Math.min(100, 250 - activeConfetti.size);

      for (let i = 0; i < count; i++) {
        const piece = document.createElement("span");
        const spread = random(-350, 350);
        const rotation = random(-720, 720);

        piece.className = "confetti-piece";
        piece.style.left = `${originX}px`;
        piece.style.top = `${originY}px`;
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.borderRadius = Math.random() > 0.5 ? "50%" : "2px";
        confetti.append(piece);

        const animation = piece.animate(
          [
            {
              transform: "translate(0, 0) rotate(0deg)",
              opacity: 1,
            },
            {
              transform: `translate(${spread * 0.6}px, ${-random(100, 300)}px) rotate(${rotation / 2}deg)`,
              opacity: 1,
              offset: 0.4,
            },
            {
              transform: `translate(${spread}px, ${window.innerHeight - originY + 40}px) rotate(${rotation}deg)`,
              opacity: 0,
            },
          ],
          {
            duration: random(1400, 2300),
            easing: "linear",
            fill: "forwards",
          }
        );

        activeConfetti.add(animation);

        const cleanup = () => {
          piece.remove();
          activeConfetti.delete(animation);
        };

        animation.finished.then(cleanup, cleanup);
      }
    }

    motionPreference.addEventListener("change", () => {
      snowEnabled = !motionPreference.matches;
      updateSnow();

      if (motionPreference.matches) {
        for (const animation of activeConfetti) {
          animation.cancel();
        }
      }
    });

    const loginForm = document.querySelector("form");
    const emailInput = document.querySelector("#email");
    const passwordInput = document.querySelector("#password");

    if (!loginForm || !emailInput || !passwordInput) {
      return;
    }

    loginForm.noValidate = true;

    let loginMessage = document.querySelector("#login-message");

    if (!loginMessage) {
      loginMessage = document.createElement("p");
      loginMessage.id = "login-message";
      loginMessage.className = "party-message";
      loginForm.append(loginMessage);
    }

    loginMessage.setAttribute("role", "status");
    loginMessage.setAttribute("aria-live", "polite");
    loginMessage.setAttribute("aria-atomic", "true");

    const rememberInput = loginForm.querySelector('input[name="remember"]');
    const originalFormDisplay = loginForm.style.display;
    const previousElement = loginForm.previousElementSibling;
    const loginIntro = previousElement && previousElement.tagName === "P" ? previousElement : null;
    const originalIntroDisplay = loginIntro ? loginIntro.style.display : "";
    const sessionKey = "pinkie-demo-session-v1";
    const demoEmail = "pinkie@example.com";
    const temporaryDuration = 60 * 60 * 1000;
    const rememberedDuration = 7 * 24 * 60 * 60 * 1000;
    let currentSession = null;
    let expirationTimer = null;

    const welcomeScreen = document.createElement("section");
    welcomeScreen.id = "welcome-screen";
    welcomeScreen.setAttribute("aria-label", "Твой профиль");
    welcomeScreen.hidden = true;
    welcomeScreen.style.display = "none";
    welcomeScreen.style.gap = "20px";

    const welcomeText = document.createElement("p");
    welcomeText.textContent = "Ты вошла! С праздником ♡";
    welcomeText.style.margin = "0";
    welcomeText.style.lineHeight = "1.6";

    const profileEmail = document.createElement("p");
    profileEmail.id = "profile-email";
    profileEmail.style.margin = "0";
    profileEmail.style.overflowWrap = "anywhere";

    const sessionNotice = document.createElement("p");
    sessionNotice.className = "party-message";
    sessionNotice.setAttribute("role", "status");
    sessionNotice.setAttribute("aria-live", "polite");

    const logoutButton = document.createElement("button");
    logoutButton.id = "logout-button";
    logoutButton.type = "button";
    logoutButton.textContent = "Выйти";

    welcomeScreen.append(welcomeText, profileEmail, sessionNotice, logoutButton);
    loginForm.before(welcomeScreen);

    function removeSavedSession(storageName) {
      try {
        window[storageName].removeItem(sessionKey);
        return true;
      } catch {
        return false;
      }
    }

    function clearSavedSessions() {
      const localCleared = removeSavedSession("localStorage");
      const temporaryCleared = removeSavedSession("sessionStorage");
      return localCleared && temporaryCleared;
    }

    function readSavedSession(storageName, maximumDuration) {
      try {
        const raw = window[storageName].getItem(sessionKey);

        if (!raw) {
          return null;
        }

        const data = JSON.parse(raw);
        const now = Date.now();
        const allowedKeys = ["version", "email", "issuedAt", "expiresAt"];

        if (
          !data ||
          typeof data !== "object" ||
          Array.isArray(data) ||
          Object.keys(data).some((key) => !allowedKeys.includes(key)) ||
          data.version !== 1 ||
          data.email !== demoEmail ||
          !Number.isSafeInteger(data.issuedAt) ||
          !Number.isSafeInteger(data.expiresAt) ||
          data.issuedAt < 0 ||
          data.issuedAt > now ||
          data.expiresAt <= now ||
          data.expiresAt <= data.issuedAt ||
          data.expiresAt - data.issuedAt > maximumDuration
        ) {
          removeSavedSession(storageName);
          return null;
        }

        return {
          version: 1,
          email: data.email,
          issuedAt: data.issuedAt,
          expiresAt: data.expiresAt,
        };
      } catch {
        removeSavedSession(storageName);
        return null;
      }
    }

    function showLogin(message = "") {
      document.body.classList.remove("is-authenticated");
      currentSession = null;
      window.clearTimeout(expirationTimer);
      expirationTimer = null;
      welcomeScreen.hidden = true;
      welcomeScreen.style.display = "none";
      loginForm.hidden = false;
      loginForm.style.display = originalFormDisplay;

      if (loginIntro) {
        loginIntro.hidden = false;
        loginIntro.style.display = originalIntroDisplay;
      }

      loginMessage.textContent = message;
      passwordInput.value = "";
      emailInput.removeAttribute("aria-invalid");
      passwordInput.removeAttribute("aria-invalid");
      sessionNotice.textContent = "";

      if (rememberInput) {
        rememberInput.checked = false;
      }

      emailInput.focus();
    }

    function checkExpiration() {
      if (currentSession && currentSession.expiresAt <= Date.now()) {
        for (const storageName of ["localStorage", "sessionStorage"]) {
          try {
            const raw = window[storageName].getItem(sessionKey);
            const saved = raw ? JSON.parse(raw) : null;

            if (
              saved &&
              saved.email === currentSession.email &&
              saved.issuedAt === currentSession.issuedAt &&
              saved.expiresAt === currentSession.expiresAt
            ) {
              removeSavedSession(storageName);
            }
          } catch {
          }
        }

        showLogin("Время входа истекло. Войди ещё раз ♡");
      }
    }

    function scheduleExpiration() {
      window.clearTimeout(expirationTimer);

      if (!currentSession) {
        return;
      }

      const remaining = currentSession.expiresAt - Date.now();

      if (remaining <= 0) {
        checkExpiration();
        return;
      }

      expirationTimer = window.setTimeout(() => {
        checkExpiration();

        if (currentSession) {
          scheduleExpiration();
        }
      }, remaining);
    }

    function showWelcome(session, notice = "", moveFocus = false) {
      document.body.classList.add("is-authenticated");
      currentSession = session;
      emailInput.value = session.email;
      passwordInput.value = "";
      profileEmail.textContent = session.email;
      sessionNotice.textContent = notice;
      loginMessage.textContent = "";
      loginForm.hidden = true;
      loginForm.style.display = "none";

      if (loginIntro) {
        loginIntro.hidden = true;
        loginIntro.style.display = "none";
      }

      welcomeScreen.hidden = false;
      welcomeScreen.style.display = "grid";
      scheduleExpiration();

      if (moveFocus) {
        logoutButton.focus();
      }
    }

    function startSession(email, remember) {
      clearSavedSessions();
      const now = Date.now();
      const session = {
        version: 1,
        email,
        issuedAt: now,
        expiresAt: now + (remember ? rememberedDuration : temporaryDuration),
      };
      let notice = "";

      try {
        const storage = remember ? window.localStorage : window.sessionStorage;
        storage.setItem(sessionKey, JSON.stringify(session));
      } catch {
        notice = "Ты вошла. Браузер не смог сохранить вход: после обновления страницы войди ещё раз.";
      }

      showWelcome(session, notice, true);
    }

    for (const button of loginForm.querySelectorAll("[data-provider]")) {
      button.addEventListener("click", () => {
        const confettiOrigin = button.getBoundingClientRect();
        startSession(demoEmail, Boolean(rememberInput && rememberInput.checked));
        launchConfetti(confettiOrigin);
      });
    }

    logoutButton.addEventListener("click", () => {
      const cleared = clearSavedSessions();
      showLogin(cleared
        ? "Ты вышла. До скорой встречи ♡"
        : "Ты вышла. Браузер не смог очистить сохранённый вход.");
    });

    window.addEventListener("focus", checkExpiration);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        checkExpiration();
      }
    });

    const temporarySession = readSavedSession("sessionStorage", temporaryDuration);
    const rememberedSession = readSavedSession("localStorage", rememberedDuration);
    const restoreTemporary = temporarySession && (
      !rememberedSession || temporarySession.issuedAt >= rememberedSession.issuedAt
    );
    const restoredSession = restoreTemporary ? temporarySession : rememberedSession;

    if (restoredSession) {
      removeSavedSession(restoreTemporary ? "localStorage" : "sessionStorage");

      if (rememberInput) {
        rememberInput.checked = !restoreTemporary;
      }

      showWelcome(restoredSession);
    }

    function showLoginError(message, field) {
      loginMessage.textContent = message;
      field.setAttribute("aria-invalid", "true");
      field.focus();
    }

    for (const field of [emailInput, passwordInput]) {
      const descriptions = new Set((field.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean));
      descriptions.add(loginMessage.id);
      field.setAttribute("aria-describedby", [...descriptions].join(" "));

      field.addEventListener("input", () => {
        field.removeAttribute("aria-invalid");
        loginMessage.textContent = "";
      });
    }

    loginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      emailInput.removeAttribute("aria-invalid");
      passwordInput.removeAttribute("aria-invalid");

      const email = emailInput.value.trim().toLowerCase();
      const password = passwordInput.value;

      if (!email || !emailInput.validity.valid) {
        showLoginError("Введи почту в формате name@example.com.", emailInput);
        return;
      }

      if (
        password.length < 8 ||
        password.length > 128 ||
        !/[A-Za-z]/.test(password) ||
        !/[0-9]/.test(password)
      ) {
        showLoginError(
          "Пароль должен содержать от 8 до 128 символов, латинскую букву и цифру.",
          passwordInput
        );
        return;
      }

      if (email !== demoEmail || password !== "Pinkie2027!") {
        showLoginError("Неверная почта или пароль. Попробуй ещё раз.", passwordInput);
        return;
      }

      const loginButton = loginForm.querySelector('button[type="submit"]') || loginForm;
      const confettiOrigin = loginButton.getBoundingClientRect();
      startSession(email, Boolean(rememberInput && rememberInput.checked));
      launchConfetti(confettiOrigin);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializePage, { once: true });
  } else {
    initializePage();
  }
})();
