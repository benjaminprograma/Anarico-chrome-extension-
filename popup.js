const baseInput = document.getElementById('baseName');
const resultUser = document.getElementById('resultUser');
const resultMail = document.getElementById('resultMail');
const rerollBtn = document.getElementById('rerollBtn');
const copyBtn = document.getElementById('copyBtn');
const injectBtn = document.getElementById('injectBtn');
const modeBtns = document.querySelectorAll('.mode-btn');

const chars = 'bcdfghjklmnpqrstvwxyz0123456789';
let currentMode = 'normal';

function generarCodigo(longitud = 5) {
  let codigo = '';
  for (let i = 0; i < longitud; i++) {
    codigo += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return codigo;
}

function actualizar() {
  const nombre = baseInput.value.trim() || 'usuario';
  let final = '';

  if (currentMode === 'normal') {
    final = `${nombre}-A+${generarCodigo(5)}`;
  } else if (currentMode === 'nosymbol') {
    final = `${nombre}AnaricoCode${generarCodigo(4)}`;
  } else {
    final = `${nombre}A${generarCodigo(4)}`;
  }

  resultUser.textContent = final;
  resultMail.textContent = `${final}@AnaricoMail.com`;
}

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMode = btn.dataset.mode;
    actualizar();
  });
});

baseInput.addEventListener('input', actualizar);
rerollBtn.addEventListener('click', actualizar);

copyBtn.addEventListener('click', () => {
  navigator.clipboard.writeText(resultUser.textContent);
  copyBtn.textContent = '¡Copiado! ';
  setTimeout(() => copyBtn.textContent = ' Copiar usuario', 1500);
});

// Mete el usuario directo en el campo activo o de usuario de la página abierta
injectBtn.addEventListener('click', async () => {
  const username = resultUser.textContent;
  const email = resultMail.textContent;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: (userVal, mailVal) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const fill = (el, val) => {
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };

      // Si tenés el cursor puesto en una cajita, lo mete ahí directo
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        fill(document.activeElement, document.activeElement.type === 'email' ? mailVal : userVal);
        return;
      }

      // Si no, busca solo el campo de usuario y email de la web
      document.querySelectorAll('input').forEach(inp => {
        if (inp.offsetParent === null || inp.type === 'password' || inp.type === 'hidden') return;
        const info = `${inp.name} ${inp.id} ${inp.placeholder} ${inp.autocomplete}`.toLowerCase();
        if (inp.type === 'email' || /mail|correo/.test(info)) fill(inp, mailVal);
        else if (/user|usuario|nick|nombre|name|cuenta|account|handle/.test(info)) fill(inp, userVal);
      });
    },
    args: [username, email]
  });

  injectBtn.textContent = '¡Metido en la web! EZ ';
  setTimeout(() => injectBtn.textContent = ' Meter en la web (EZ )', 1500);
});

actualizar();
