// ============================
// 🔐 SENHA INTERATIVA - PharmaStock
// ============================

import { validatePassword } from './api.js';

// Inicializa o campo de senha com barra de força e checklist
export function setupPasswordField(inputId, options = { showStrength: true }) {
  const input = document.getElementById(inputId);
  if (!input) return;

  // Cria botão 👁️ mostrar/ocultar
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'toggle-password';
  toggle.innerHTML = '<i class="fas fa-eye"></i>';
  input.parentNode.appendChild(toggle);

  toggle.addEventListener('click', () => {
    const visible = input.type === 'text';
    input.type = visible ? 'password' : 'text';
    toggle.innerHTML = `<i class="fas fa-eye${visible ? '' : '-slash'}"></i>`;
  });

  // ❌ Se o campo não deve mostrar força (ex: login), sai aqui
  if (!options.showStrength) return;

  // Cria barra de força e checklist
  const strengthContainer = document.createElement('div');
  strengthContainer.className = 'password-strength';
  strengthContainer.innerHTML = `
    <div class="strength-bar"><div class="strength-fill"></div></div>
    <div class="strength-text"></div>
  `;
  input.parentNode.insertAdjacentElement('afterend', strengthContainer);

  const checklist = document.createElement('div');
  checklist.className = 'password-requirements';
  checklist.innerHTML = `
    <ul>
      <li id="${inputId}-req-length"><i class="fas fa-circle"></i> Pelo menos 8 caracteres</li>
      <li id="${inputId}-req-upper"><i class="fas fa-circle"></i> Uma letra maiúscula</li>
      <li id="${inputId}-req-lower"><i class="fas fa-circle"></i> Uma letra minúscula</li>
      <li id="${inputId}-req-number"><i class="fas fa-circle"></i> Um número</li>
      <li id="${inputId}-req-symbol"><i class="fas fa-circle"></i> Um símbolo (!@#...)</li>
    </ul>
  `;
  strengthContainer.insertAdjacentElement('afterend', checklist);

  input.addEventListener('input', () => {
    const val = input.value.trim();
    const validation = validatePassword(val);

    const bar = strengthContainer.querySelector('.strength-fill');
    const text = strengthContainer.querySelector('.strength-text');

    strengthContainer.classList.add('active');
    checklist.classList.add('active');

    bar.style.width =
      validation.strength.level === 'weak' ? '33%' :
      validation.strength.level === 'medium' ? '66%' : '100%';
    bar.style.backgroundColor = validation.strength.color;
    text.textContent = validation.strength.text;
    text.style.color = validation.strength.color;

    toggleCheck(`${inputId}-req-length`, val.length >= 8);
    toggleCheck(`${inputId}-req-upper`, /[A-Z]/.test(val));
    toggleCheck(`${inputId}-req-lower`, /[a-z]/.test(val));
    toggleCheck(`${inputId}-req-number`, /[0-9]/.test(val));
    toggleCheck(`${inputId}-req-symbol`, /[!@#$%^&*(),.?":{}|<>]/.test(val));
  });

  input.addEventListener('blur', () => {
    if (!input.value) {
      strengthContainer.classList.remove('active');
      checklist.classList.remove('active');
    }
  });
}


function toggleCheck(id, valid) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle('valid', valid);
  const icon = el.querySelector('i');
  icon.className = valid ? 'fas fa-check-circle' : 'fas fa-circle';
}
