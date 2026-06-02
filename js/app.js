/**
 * BioLaunch - SPA Main Orchestrator
 * Controls the routing engine, team registration profile, informational modals,
 * and teacher classroom reset actions.
 */
(function(window) {
  'use strict';

  const BioApp = {
    init: function() {
      this.bindNavigation();
      this.checkTeamNameState();
      this.bindModals();
      
      // Initialize sub-modules
      if (window.BioDesignLab) window.BioDesignLab.init();
      if (window.BioChallenge) window.BioChallenge.init();
      
      // Render badges
      if (window.BioChallenge && window.BioChallenge.renderBadgesOnHome) {
        window.BioChallenge.renderBadgesOnHome();
      }

      // Render home statistics / best score
      this.updateHomeStats();
    },

    bindNavigation: function() {
      const self = this;

      // SPA Router
      const routes = {
        'nav-home-btn': 'view-home',
        'nav-lab-btn': 'view-lab',
        'nav-challenge-btn': 'view-challenge',
        'nav-sandbox-btn': 'view-sandbox',
        'home-to-lab-btn': 'view-lab',
        'home-to-challenge-btn': 'view-challenge',
        'home-to-sandbox-btn': 'view-sandbox'
      };

      Object.keys(routes).forEach(btnId => {
        const btn = document.getElementById(btnId);
        if (btn) {
          btn.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Check team name requirement for Challenge Mode
            const targetView = routes[btnId];
            if (targetView === 'view-challenge' || targetView === 'view-lab') {
              const teamName = window.BioStorage.getTeamName();
              if (!teamName) {
                alert("Welcome, Engineer! Please register your Team Name on the home screen first before launching designs.");
                self.switchView('view-home');
                document.getElementById('team-name-input')?.focus();
                return;
              }
            }

            self.switchView(targetView);
          });
        }
      });

      // Reset team name button
      const editTeamBtn = document.getElementById('edit-team-btn');
      if (editTeamBtn) {
        editTeamBtn.addEventListener('click', function() {
          window.BioStorage.clearTeamName();
          self.checkTeamNameState();
        });
      }

      // Register team name button
      const registerForm = document.getElementById('team-registration-form');
      if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
          e.preventDefault();
          const input = document.getElementById('team-name-input');
          const name = input ? input.value : '';
          
          if (name.trim().length < 2) {
            alert("Please enter a valid Team Name (at least 2 letters)!");
            return;
          }

          window.BioStorage.setTeamName(name);
          self.checkTeamNameState();
          
          // Re-render
          if (window.BioChallenge && window.BioChallenge.renderBadgesOnHome) {
            window.BioChallenge.renderBadgesOnHome();
          }
        });
      }

      // Teacher Admin Reset
      const teacherReset = document.getElementById('teacher-reset-btn');
      if (teacherReset) {
        teacherReset.addEventListener('click', function() {
          if (confirm("TEACHER ADMIN: Reset all team names, saved designs, unlocked badges, and local leaderboard records? This cannot be undone.")) {
            window.BioStorage.resetAll();
            localStorage.removeItem('biolaunch_best_dist');
            localStorage.removeItem('biolaunch_unlocked_levels');
            alert("System reset completed successfully! Page will reload.");
            window.location.reload();
          }
        });
      }
    },

    switchView: function(viewId) {
      const views = ['view-home', 'view-lab', 'view-challenge', 'view-sandbox'];
      // Pause the 3D render loop whenever we leave the sandbox
      if (viewId !== 'view-sandbox' && window.BioSandbox) window.BioSandbox.onHide();
      views.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          if (id === viewId) {
            el.classList.remove('hidden');
          } else {
            el.classList.add('hidden');
          }
        }
      });

      // Update navbar links active styling
      const navLinks = {
        'nav-home-btn': 'view-home',
        'nav-lab-btn': 'view-lab',
        'nav-challenge-btn': 'view-challenge',
        'nav-sandbox-btn': 'view-sandbox'
      };

      Object.keys(navLinks).forEach(linkId => {
        const link = document.getElementById(linkId);
        if (link) {
          if (navLinks[linkId] === viewId) {
            link.classList.add('text-teal-400', 'border-b-2', 'border-teal-400');
            link.classList.remove('text-slate-300');
          } else {
            link.classList.remove('text-teal-400', 'border-b-2', 'border-teal-400');
            link.classList.add('text-slate-300');
          }
        }
      });

      // Specific sub-mode updates
      if (viewId === 'view-lab') {
        if (window.BioDesignLab) {
          window.BioDesignLab.resetLabState();
          window.BioDesignLab.updateSimulationValues();
        }
      } else if (viewId === 'view-challenge') {
        if (window.BioChallenge) {
          window.BioChallenge.resetLevel();
          window.BioChallenge.updateChallengeValues();
        }
      } else if (viewId === 'view-sandbox') {
        if (window.BioSandbox) window.BioSandbox.onShow();
      } else if (viewId === 'view-home') {
        this.updateHomeStats();
      }
    },

    checkTeamNameState: function() {
      const teamName = window.BioStorage.getTeamName();
      const formContainer = document.getElementById('registration-container');
      const activeContainer = document.getElementById('active-team-container');
      const activeNameLabel = document.getElementById('active-team-name');

      if (teamName) {
        if (formContainer) formContainer.classList.add('hidden');
        if (activeContainer) activeContainer.classList.remove('hidden');
        if (activeNameLabel) activeNameLabel.textContent = teamName;
      } else {
        if (formContainer) formContainer.classList.remove('hidden');
        if (activeContainer) activeContainer.classList.add('hidden');
        const input = document.getElementById('team-name-input');
        if (input) input.value = '';
      }
    },

    bindModals: function() {
      // Explainer Modal
      const openExplainer = document.getElementById('open-explainer-btn');
      const closeExplainer = document.getElementById('close-explainer-btn');
      const explainerModal = document.getElementById('explainer-modal');

      if (openExplainer && explainerModal) {
        openExplainer.addEventListener('click', function(e) {
          e.preventDefault();
          explainerModal.classList.remove('hidden');
        });
      }

      if (closeExplainer && explainerModal) {
        closeExplainer.addEventListener('click', function() {
          explainerModal.classList.add('hidden');
        });
      }

      // Close modals when clicking overlay
      const modals = ['explainer-modal', 'quiz-modal', 'champion-summary-modal'];
      modals.forEach(id => {
        const modal = document.getElementById(id);
        if (modal) {
          modal.addEventListener('click', function(e) {
            if (e.target === modal) {
              // Quiz modal should not close on overlay click to prevent skips!
              if (id !== 'quiz-modal') {
                modal.classList.add('hidden');
              }
            }
          });
        }
      });

      // Close Champion Summary
      const closeChamp = document.getElementById('close-champ-btn');
      if (closeChamp) {
        closeChamp.addEventListener('click', function() {
          document.getElementById('champion-summary-modal').classList.add('hidden');
        });
      }
    },

    updateHomeStats: function() {
      const bestDist = parseFloat(localStorage.getItem('biolaunch_best_dist') || '0');
      const bestEl = document.getElementById('home-best-dist-text');
      if (bestEl) {
        bestEl.textContent = bestDist > 0 ? `${bestDist.toFixed(2)} meters` : 'No launches recorded yet';
      }

      // Trigger badge grid refresh
      if (window.BioChallenge && window.BioChallenge.renderBadgesOnHome) {
        window.BioChallenge.renderBadgesOnHome();
      }

      // Render tournament leaderboards on home screen too!
      const homeLboard = document.getElementById('home-leaderboard-tbody');
      if (homeLboard) {
        const scores = window.BioStorage.getLeaderboard();
        if (scores.length === 0) {
          homeLboard.innerHTML = `<tr><td colspan="4" class="text-center italic text-slate-500 text-[11px] py-3">No scores registered yet. Claim the tournament trials!</td></tr>`;
          return;
        }

        let html = '';
        scores.slice(0, 5).forEach((s, idx) => {
          const cfg = s.config || {};
          const rankClass = idx === 0 ? 'rank-1' : (idx === 1 ? 'rank-2' : (idx === 2 ? 'rank-3' : ''));
          html += `
            <tr class="text-[11px]">
              <td class="font-black ${rankClass}">${idx + 1}</td>
              <td class="font-bold text-sky-400">${s.teamName}</td>
              <td class="text-slate-300">${cfg.forearmLength}cm · power ${cfg.actuatorLevel}</td>
              <td class="font-black text-emerald-400 text-right">${s.distance} m</td>
            </tr>
          `;
        });
        homeLboard.innerHTML = html;
      }
    }
  };

  // Run on page load
  window.addEventListener('DOMContentLoaded', function() {
    BioApp.init();
  });

  // Export to global scope
  window.BioApp = BioApp;

})(window);
