/**
 * BioLaunch - Storage Layer
 * Manages local persistence for team profiles, saved designs, leaderboard records, and badges.
 */
(function(window) {
  'use strict';

  const STORAGE_KEYS = {
    TEAM_NAME: 'biolaunch_team_name',
    SAVED_DESIGNS: 'biolaunch_saved_designs',
    LEADERBOARD: 'biolaunch_leaderboard',
    UNLOCKED_BADGES: 'biolaunch_badges'
  };

  const BioStorage = {
    // Team Profile
    getTeamName: function() {
      return localStorage.getItem(STORAGE_KEYS.TEAM_NAME) || '';
    },
    setTeamName: function(name) {
      if (name) {
        localStorage.setItem(STORAGE_KEYS.TEAM_NAME, name.trim());
      }
    },
    clearTeamName: function() {
      localStorage.removeItem(STORAGE_KEYS.TEAM_NAME);
    },

    // Unlocked Badges
    getUnlockedBadges: function() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.UNLOCKED_BADGES)) || [];
      } catch (e) {
        return [];
      }
    },
    unlockBadge: function(badgeId) {
      const badges = this.getUnlockedBadges();
      if (!badges.includes(badgeId)) {
        badges.push(badgeId);
        localStorage.setItem(STORAGE_KEYS.UNLOCKED_BADGES, JSON.stringify(badges));
        return true; // Badge was newly unlocked
      }
      return false; // Already unlocked
    },
    clearBadges: function() {
      localStorage.removeItem(STORAGE_KEYS.UNLOCKED_BADGES);
    },

    // Saved Designs (Mode A Free-Play)
    getSavedDesigns: function() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.SAVED_DESIGNS)) || [];
      } catch (e) {
        return [];
      }
    },
    saveDesign: function(design) {
      const designs = this.getSavedDesigns();
      // Add timestamp to ensure uniqueness
      design.id = design.id || 'design_' + Date.now();
      design.timestamp = design.timestamp || new Date().toLocaleString();
      designs.unshift(design); // Newest first
      localStorage.setItem(STORAGE_KEYS.SAVED_DESIGNS, JSON.stringify(designs.slice(0, 10))); // Cap at 10
      return design;
    },
    deleteDesign: function(designId) {
      let designs = this.getSavedDesigns();
      designs = designs.filter(d => d.id !== designId);
      localStorage.setItem(STORAGE_KEYS.SAVED_DESIGNS, JSON.stringify(designs));
    },

    // Leaderboard Records (Mode B Challenge)
    getLeaderboard: function() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.LEADERBOARD)) || [];
      } catch (e) {
        return [];
      }
    },
    submitScore: function(teamName, level, score, distance, config) {
      if (!teamName) return;
      const leaderboard = this.getLeaderboard();
      const newEntry = {
        teamName: teamName.trim(),
        level: level,
        score: Math.round(score),
        distance: parseFloat(distance.toFixed(2)),
        config: config, // Store forearm materials, length, actuator configuration
        timestamp: new Date().toLocaleDateString()
      };
      
      // Update existing or append new
      const existingIdx = leaderboard.findIndex(e => e.teamName.toLowerCase() === teamName.toLowerCase() && e.level === level);
      if (existingIdx !== -1) {
        // Keep the higher score/distance
        if (score > leaderboard[existingIdx].score || (score === leaderboard[existingIdx].score && distance > leaderboard[existingIdx].distance)) {
          leaderboard[existingIdx] = newEntry;
        }
      } else {
        leaderboard.push(newEntry);
      }

      // Sort: level descending, then score descending, then distance descending
      leaderboard.sort((a, b) => {
        if (a.level !== b.level) {
          return b.level - a.level;
        }
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        return b.distance - a.distance;
      });

      localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(leaderboard.slice(0, 50))); // Cap at top 50
      return leaderboard;
    },
    clearLeaderboard: function() {
      localStorage.removeItem(STORAGE_KEYS.LEADERBOARD);
    },

    // Clean reset (for teachers between classes)
    resetAll: function() {
      this.clearTeamName();
      this.clearBadges();
      localStorage.removeItem(STORAGE_KEYS.SAVED_DESIGNS);
      this.clearLeaderboard();
      // Also clear progress keys written directly by other modules
      localStorage.removeItem('biolaunch_best_dist');
      localStorage.removeItem('biolaunch_unlocked_levels');
    }
  };

  // Export to global scope
  window.BioStorage = BioStorage;

})(window);
