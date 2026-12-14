const safeLetters = 'bcdfghjklmnpqrstvwxyz';
const safeNumbers = '0123456789';
const safeAll = safeLetters + safeNumbers;

function randomStr(pool, len) {
  let res = '';
  for (let i = 0; i < Math.max(1, len); i++) {
    res += pool.charAt(Math.floor(Math.random() * pool.length));
  }
  return res;
}

function setNativeValue(input, value) {
  const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  valueSetter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function getAnaricoCode(input, baseName, isEmail) {
  const domain = isEmail ? '@AnaricoMail.com' : '';
  const rawMax = input.maxLength > 0 ? input.maxLength : 50;
  const maxLen = rawMax - domain.length;
  const pattern = input.getAttribute('pattern');

  // Límite mínimo oficial de Anarico v1.1 (9 caracteres para usuario)
  if (maxLen < 9) return isEmail ? 'A+Error@AnaricoMail.com' : 'A+Error';

  let allowsSymbols = true;
  let allowsNumbers = true;

  if (pattern && !isEmail) {
    try {
      const regex = new RegExp(`^(?:${pattern})$`);
      allowsSymbols = regex.test('test-A+12');
      allowsNumbers = regex.test('test123');
    } catch (e) {
      allowsSymbols = false;
    }
  }

  const pool = allowsNumbers ? safeAll : safeLetters;

  // 1. Modo estándar: nombre-A+#####
  if (allowsSymbols && maxLen >= 11) {
    const codeLen = Math.min(5, Math.max(2, maxLen - baseName.length - 3));
    const trimmedBase = baseName.slice(0, maxLen - codeLen - 3);
    return `${trimmedBase}-A+${randomStr(pool, codeLen)}${domain}`;
  }

  // 2. Sin + ni - con espacio: nombreAnaricoCode####
  const longTag = 'AnaricoCode';
  if (maxLen >= baseName.length + longTag.length + 3) {
    return `${baseName}${longTag}${randomStr(pool, 4)}${domain}`;
  }

  // 3. Corto / estricto (mínimo 9): nombreA####
  const codeLen = Math.min(5, Math.max(2, maxLen - baseName.length - 1));
  const trimmedBase = baseName.slice(0, maxLen - codeLen - 1);
  return `${trimmedBase}A${randomStr(pool, codeLen)}${domain}`;
}

function esCampoDeRegistro(input) {
  if (input.dataset.anaricoReady || input.type === 'hidden' || input.type === 'password') return false;
  if (input.offsetParent === null) return false; // Ignora inputs invisibles

  const info = `${input.name} ${input.id} ${input.placeholder} ${input.autocomplete} ${input.getAttribute('aria-label') || ''}`.toLowerCase();
  if (/search|buscar|query/.test(info)) return false;

  if (input.type === 'email' || /mail|correo/.test(info)) return 'email';
  if (/user|usuario|nick|nombre|name|cuenta|account|handle/.test(info)) return 'user';
  return false;
}

function inyectarBotones() {
  document.querySelectorAll('input').forEach(input => {
    const tipo = esCampoDeRegistro(input);
    if (!tipo) return;

    input.dataset.anaricoReady = 'true';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = tipo === 'email' ? 'AnaricoMail ' : 'Anarico ';
    btn.style.cssText = 'margin:4px 0 4px 6px; padding:4px 8px; background:#f87171; color:#fff; border:none; border-radius:6px; cursor:pointer; font-weight:bold; font-size:12px; z-index:9999;';

    btn.addEventListener('click', () => {
      const currentVal = input.value.trim();
      // Solo actualiza la base si el usuario escribió algo distinto a lo último generado por Anarico
      if (currentVal !== '' && currentVal !== input.dataset.anaricoLastGenerated) {
        input.dataset.anaricoBase = currentVal.split('@')[0];
      } else if (!input.dataset.anaricoBase) {
        input.dataset.anaricoBase = 'usuario';
      }

      const finalValue = getAnaricoCode(input, input.dataset.anaricoBase, tipo === 'email');
      input.dataset.anaricoLastGenerated = finalValue;
      setNativeValue(input, finalValue);
    });

    input.insertAdjacentElement('afterend', btn);
  });
}

inyectarBotones();
new MutationObserver(inyectarBotones).observe(document.body, { childList: true, subtree: true });
