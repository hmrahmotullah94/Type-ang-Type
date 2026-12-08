(() => {
  const bar = document.getElementById("pwaBar");
  const btn = document.getElementById("installButton");
  const statusEl = document.getElementById("pwaStatus");

  let deferredPrompt = null;

  const isStandaloneMode = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.navigator.standalone === true;

  const isIosDevice = () =>
    /iphone|ipad|ipod/i.test(window.navigator.userAgent || "");

  const hideInstallBar = () => {
    if (bar) {
      bar.hidden = true;
      bar.style.display = "none";
    }
  };

  const showBarWithMessage = (msg, showBtn) => {
    if (!bar || isStandaloneMode()) return;
    bar.hidden = false;
    bar.style.display = "flex";
    if (statusEl) statusEl.textContent = msg;
    if (btn) {
      btn.hidden = !showBtn;
      btn.disabled = !showBtn;
      btn.style.display = showBtn ? "inline-block" : "none";
    }
  };

  if (isStandaloneMode()) {
    hideInstallBar();
    return;
  }

  // শুরুতে নেটিভ প্রম্পট না আসা পর্যন্ত বাটন লুকিয়ে রাখুন
  if (isIosDevice()) {
    showBarWithMessage("Safari-এর Share মেনু থেকে 'Add to Home Screen' চাপুন", false);
  } else {
    hideInstallBar();
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showBarWithMessage("ফোন বা কম্পিউটারে PWA হিসেবে ইনস্টল করুন", true);
  });

  if (btn) {
    btn.addEventListener("click", async () => {
      if (!deferredPrompt) {
        showBarWithMessage("ব্রাউজার মেনু (⋮) থেকে 'Install app' বা 'Add to Home screen' চাপুন", false);
        return;
      }

      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      btn.disabled = true;

      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === "accepted") {
          hideInstallBar();
        } else {
          btn.disabled = false;
          showBarWithMessage("ইনস্টল বাতিল হয়েছে; আবার চেষ্টা করতে পারেন", true);
        }
      } catch (_) {
        btn.disabled = false;
      }
    });
  }

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    hideInstallBar();
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js", { scope: "./" })
        .then((reg) => {
          if (reg.waiting) {
            reg.waiting.postMessage({ type: "SKIP_WAITING" });
          }
          reg.addEventListener("updatefound", () => {
            const newWorker = reg.installing;
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                  newWorker.postMessage({ type: "SKIP_WAITING" });
                }
              });
            }
          });
        })
        .catch((err) => {
          console.error("SW registration failed:", err);
        });
    });
  }
})();
