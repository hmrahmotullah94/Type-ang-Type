(() => {
  const bar = document.getElementById("pwaBar");
  const btn = document.getElementById("installButton");
  const statusEl = document.getElementById("pwaStatus");

  let deferredPrompt = null;

  const isStandaloneMode = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.navigator.standalone === true;

  const hideInstallBar = () => {
    if (bar) {
      bar.hidden = true;
      bar.style.display = "none";
    }
  };

  const showInstallReady = () => {
    if (!bar || !btn || isStandaloneMode()) return;
    bar.hidden = false;
    bar.style.display = "flex";
    btn.hidden = false;
    btn.disabled = false;
    btn.style.display = "inline-block";
    if (statusEl) {
      statusEl.textContent = "ফোন বা কম্পিউটারে PWA হিসেবে ইনস্টল করুন";
    }
  };

  if (isStandaloneMode()) {
    hideInstallBar();
  } else {
    showInstallReady();
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallReady();
  });

  if (btn) {
    btn.addEventListener("click", async () => {
      if (!deferredPrompt) {
        if (statusEl) {
          statusEl.textContent = "ব্রাউজারের মেনু থেকে 'Add to Home screen' বা 'Install app' ব্যবহার করুন";
        }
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
          if (statusEl) {
            statusEl.textContent = "ইনস্টল বাতিল হয়েছে; চাইলে আবার চেষ্টা করতে পারেন";
          }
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
        })
        .catch((err) => {
          console.error("SW registration failed:", err);
        });
    });
  }
})();
