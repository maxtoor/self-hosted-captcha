const captchaBox = document.getElementById("captchaBox");
const captchaForm = document.getElementById("captchaForm");
const answerInput = document.getElementById("answer");
const statusEl = document.getElementById("status");
const metaEl = document.getElementById("meta");
const refreshButton = document.getElementById("refreshButton");

let captchaId = null;

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`.trim();
}

function renderExpiry(expiresAt) {
  const expiresAtDate = new Date(expiresAt);
  metaEl.textContent = `Scade alle ${expiresAtDate.toLocaleTimeString("it-IT")}`;
}

async function loadCaptcha() {
  setStatus("");
  answerInput.value = "";
  captchaBox.textContent = "Caricamento CAPTCHA...";

  const response = await fetch("/api/captcha/new");
  const data = await response.json();

  captchaId = data.id;
  captchaBox.innerHTML = data.svg;
  renderExpiry(data.expiresAt);
}

captchaForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  setStatus("Verifica in corso...");

  const response = await fetch("/api/captcha/verify", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      captchaId,
      answer: answerInput.value
    })
  });

  const data = await response.json();

  if (data.ok) {
    setStatus(data.message, "success");
  } else {
    setStatus(data.message, "error");
  }

  await loadCaptcha();
});

refreshButton.addEventListener("click", loadCaptcha);

loadCaptcha().catch(() => {
  setStatus("Impossibile caricare il CAPTCHA.", "error");
});
