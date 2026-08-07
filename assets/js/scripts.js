document.querySelector('.section--guestbook').style.background =
   `url('${bgImage}') center / cover no-repeat fixed`;


/* ===========================
   Compteur de caractères
   =========================== */
document.addEventListener('DOMContentLoaded', () => {
   const gbMsg = document.getElementById('gb-message');
   const gbCount = document.getElementById('gb-count');
   if (gbMsg && gbCount) {
      const max = parseInt(gbMsg.getAttribute('maxlength') || '0', 10);
      const renderCount = () => {
         const len = gbMsg.value.length;
         gbCount.textContent = max ? `${len}/${max}` : `${len}`;
         if (max) gbCount.classList.toggle('warn', max - len <= 40);
      };
      gbMsg.addEventListener('input', renderCount);
      renderCount();
   }
});

/* ==========================================================
   Invitation (sélection boissons + soumission + annulation)
   ========================================================== */
document.addEventListener('DOMContentLoaded', () => {
   'use strict';
   const $ = window.jQuery || window.$;
   const getEl = (id) => document.getElementById(id);

   const urlBoissonsEl = getEl('url');
   const urlAnnulationEl = getEl('url_annulation');
   const codeInviteEl = getEl('codeInvite') || getEl('code_invite');

   const urlBoissons = urlBoissonsEl?.value || urlBoissonsEl?.getAttribute('value') || null;
   const urlAnnulation = urlAnnulationEl?.value || urlAnnulationEl?.getAttribute('value') || null;
   const codeInvite = codeInviteEl?.value || codeInviteEl?.getAttribute('value') || (typeof window.codeInvite !== 'undefined' ? window.codeInvite : null);

   const MAX = 2;
   const selected = new Set();
   let submitTimer = null;

   const grid = document.getElementById('beverages-grid');
   const groups = Array.from(document.querySelectorAll('#beverages-grid .card-group'));

   const cardKey = (card) => card?.getAttribute('data-key');

   function hydrateSelectionFromDOM() {
      selected.clear();
      const pre = Array.from(document.querySelectorAll('#beverages-grid .beverage-card.selected'));
      for (const card of pre) {
         const key = cardKey(card);
         if (!key) {
            card.classList.remove('selected');
            continue;
         }
         if (selected.size < MAX) {
            selected.add(key);
            card.classList.add('selected');
         } else {
            card.classList.remove('selected');
         }
      }
      // Option: scheduleSubmit(300);
   }
   hydrateSelectionFromDOM();

   function toggleCard(card) {
      const key = cardKey(card);
      if (!key) return;
      if (selected.has(key)) {
         selected.delete(key);
         card.classList.remove('selected');
         scheduleSubmit();
         return;
      }
      if (selected.size >= MAX) {
         showNotif('info', `Vous pouvez choisir au maximum ${MAX} boissons.`);
         return;
      }
      selected.add(key);
      card.classList.add('selected');
      scheduleSubmit();
   }

   // Attach listeners to each card-group to limit event bubbling issues
   if (grid && groups.length) {
      groups.forEach(group => {
         group.addEventListener('click', (e) => {
            const card = e.target.closest('.beverage-card');
            if (!card || !group.contains(card)) return;
            toggleCard(card);
         });
      });
   }

   function scheduleSubmit(delay = 3000) {
      if (!urlBoissons || !codeInvite) return;
      if (submitTimer) clearTimeout(submitTimer);
      submitTimer = setTimeout(() => {
         soumettreSelections();
      }, delay);
   }

   function soumettreSelections() {
      try {
         // Vérif des éléments DOM
         const urlElement = document.getElementById('url');
         const codeInviteElement = document.getElementById('codeInvite');

         // Lecture sécurisée
         const url = urlElement?.value || urlElement?.getAttribute("value");
         const codeInviteVal = "PMM";

         if (!url || !codeInviteVal) {
            showNotif('error', 'Paramètres manquants pour la soumission.');
            return;
         }

         // Préparation payload
         const boissons = Array.from(selected);

         const payload = {
            codeInvite: codeInviteVal,
            boissons: JSON.stringify(boissons)
         };

         // Envoi AJAX
         $.ajax({
            url: url,
            type: 'POST',
            data: payload,
            success: function () {
               showNotif('success', 'Votre choix a été enregistré');
            },
            error: function (xhr, textStatus, errorThrown) {
               showNotif('error', 'Une erreur est survenue lors de la soumission.');
            }
         });

      } catch (err) {
         showNotif('error', 'Une erreur est survenue lors de la soumission.');
      }
   }


   window.Soumettre = soumettreSelections;
   window.soumettreSelections = soumettreSelections;

   async function runAnnulation() {
      if (!urlAnnulation) {
         showNotif('error', 'URL d’annulation manquante.');
         return;
      }
      try {
         $.ajax({
            url: document.getElementById('url_annulation').getAttribute("value"),
            type: 'GET',
            async: false,
            success: function (data) {
               showNotif('success', 'Votre invitation a été annulée avec succès');
            },
            error: function (xhr, textStatus, errorThrown) {

            }
         })
      } catch {
         showNotif('error', 'Impossible d’annuler pour le moment. Réessayez.');
      }
   }
   window.annuler = function annuler() {
      const modal = document.getElementById('custom-modal');
      if (modal) {
         openModal({
            title: 'Annuler votre invitation ?',
            message: "Une fois votre invitation annulée, vous ne serez plus considéré comme invité.",
            onConfirm: runAnnulation,
            onCancel: () => showNotif('info', 'Annulation interrompue')
         });
      } else {
         if (confirm("Annuler votre invitation ?")) runAnnulation();
      }
   };
});

/* ===========================
   Livre d'or - Submit handler (manquant auparavant)
   =========================== */
function handleGuestbookSubmit(e) {
   if (e && e.preventDefault) e.preventDefault();
   const msg = document.getElementById('gb-message')?.value?.trim();
   if (!msg) {
      showNotif('error', 'Votre message est vide.');
      return false;
   }
   showNotif('success', 'Merci pour votre message !');
   // TODO: faire un POST si besoin.
   return false;
}

/* ===========================
   Notifs / Modale (helpers)
   =========================== */
function showNotif(type, message, duration = 3000) {
   const notif = document.getElementById('notif-toast');
   if (!notif) return;
   notif.className = `notif-toast ${type}`;
   notif.textContent = message;
   notif.classList.remove('hidden');
   setTimeout(() => {
      notif.classList.add('hidden');
   }, duration);
}

function openModal({
   title,
   message,
   onConfirm,
   onCancel
}) {
   const modal = document.getElementById('custom-modal');
   const titleEl = document.getElementById('modal-title');
   const msgEl = document.getElementById('modal-message');
   const confirmBtn = document.getElementById('modal-confirm');
   const cancelBtn = document.getElementById('modal-cancel');
   if (!modal || !titleEl || !msgEl || !confirmBtn || !cancelBtn) {
      if (confirm(message || title || 'Confirmer ?')) onConfirm?.();
      else onCancel?.();
      return;
   }
   // Stop propagation to avoid clicks leaking to grid
   modal.addEventListener('click', (ev) => ev.stopPropagation(), {
      once: true
   });
   titleEl.textContent = title || '';
   msgEl.textContent = message || '';
   confirmBtn.onclick = () => {
      closeModal();
      onConfirm?.();
   };
   cancelBtn.onclick = () => {
      closeModal();
      onCancel?.();
   };
   modal.classList.remove('hidden');
}

function closeModal() {
   document.getElementById('custom-modal')?.classList.add('hidden');
}