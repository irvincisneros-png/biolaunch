/**
 * BioLaunch - Mode B: Engineering Challenge
 * Manages game levels 1 to 4, target parameters, budget and weight limits,
 * quiz knowledge gates, badge unlock triggers, and local high-score leaderboard tracking.
 */
(function(window) {
  'use strict';

  const BioChallenge = {
    activeLevelIdx: 0,
    unlockedLevelsCount: 1, // persisted
    
    config: {
      forearmLength: 30,
      pivotPosition: 'normal',
      actuatorId: 'elastic',
      actuatorLevel: 3,
      materialId: 'dowel',
      jointId: 'standard',
      baseId: 'clamp',
      releaseAngle: 45
    },

    isLaunching: false,
    animationFrameId: null,

    levels: [
      {
        id: 1,
        name: "Stage 1: Warm-Up Trials",
        description: "Launch the ping-pong ball anywhere beyond <strong>2.0 meters</strong> to test your controls. Keep structural bending stress low to avoid snapping!",
        targetMin: 2.0,
        targetMax: 99.0,
        budget: 100,
        weightLimit: Infinity,
        instructions: "Goal: Launch distance > 2m. No material failure."
      },
      {
        id: 2,
        name: "Stage 2: Precision Target",
        description: "Land the ping-pong ball precisely inside the neon athletics zone at <strong>8.0 to 10.0 meters</strong>. Balance forearm length and actuator tension to dial in your accuracy.",
        targetMin: 8.0,
        targetMax: 10.0,
        budget: 100,
        weightLimit: Infinity,
        instructions: "Goal: Hit target at 8.0m - 10.0m."
      },
      {
        id: 3,
        name: "Stage 3: Lightweight & Lean",
        description: "Athletes need a lightweight prosthetic for long-term comfort. Land the ball inside the zone at <strong>6.0 to 8.0 meters</strong>, but keep assembly weight <strong>under 300g</strong> and total cost <strong>under 60 credits</strong>!",
        targetMin: 6.0,
        targetMax: 8.0,
        budget: 60,
        weightLimit: 300,
        instructions: "Goal: Hit target at 6.0m - 8.0m. Weight < 300g, Cost < 60cr."
      },
      {
        id: 4,
        name: "Stage 4: The Athletics Tournament",
        description: "Maximize your launch distance within the <strong>100 credit budget</strong>! Land a monumental throw to secure a spot at the top of the classroom leaderboard. Avoid structural failure!",
        targetMin: 0.1,
        targetMax: 99.0,
        budget: 100,
        weightLimit: Infinity,
        instructions: "Goal: Maximize distance! Top the leaderboard."
      }
    ],

    init: function() {
      this.loadSavedProgress();
      this.bindEvents();
      this.selectLevel(this.activeLevelIdx);
    },

    loadSavedProgress: function() {
      const savedCount = parseInt(localStorage.getItem('biolaunch_unlocked_levels') || '1');
      this.unlockedLevelsCount = savedCount;
      this.updateLevelSelectorsUI();
    },

    bindEvents: function() {
      const self = this;

      // Inputs change listeners
      const inputs = [
        'ch-forearm-length',
        'ch-release-angle',
        'ch-material',
        'ch-actuator-type',
        'ch-actuator-level',
        'ch-joint-type',
        'ch-base-type',
        'ch-pivot-pos'
      ];

      inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('input', function() {
            self.readInputs();
            self.updateChallengeValues();
          });
        }
      });

      // Level tab buttons
      for (let i = 1; i <= 4; i++) {
        const tab = document.getElementById(`ch-lvl-tab-${i}`);
        if (tab) {
          tab.addEventListener('click', function() {
            if (i <= self.unlockedLevelsCount) {
              self.selectLevel(i - 1);
            } else {
              alert(`Stage ${i} is currently locked! Pass the previous stages and their anatomy quiz gates to unlock.`);
            }
          });
        }
      }

      // Launch button
      const launchBtn = document.getElementById('ch-launch-btn');
      if (launchBtn) {
        launchBtn.addEventListener('click', function() {
          self.launchChallengeArm();
        });
      }

      // Reset level state
      const resetBtn = document.getElementById('ch-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function() {
          self.resetLevel();
        });
      }

      // Quiz modal click handlers
      const quizSubmit = document.getElementById('quiz-submit-btn');
      if (quizSubmit) {
        quizSubmit.addEventListener('click', function() {
          self.submitQuizAnswer();
        });
      }
    },

    readInputs: function() {
      this.config.forearmLength = parseFloat(document.getElementById('ch-forearm-length').value);
      this.config.releaseAngle = parseFloat(document.getElementById('ch-release-angle').value);
      this.config.materialId = document.getElementById('ch-material').value;
      this.config.actuatorId = document.getElementById('ch-actuator-type').value;
      this.config.actuatorLevel = parseInt(document.getElementById('ch-actuator-level').value);
      this.config.jointId = document.getElementById('ch-joint-type').value;
      this.config.baseId = document.getElementById('ch-base-type').value;
      this.config.pivotPosition = document.getElementById('ch-pivot-pos').value;

      // Update text labels
      const lenVal = document.getElementById('ch-len-val');
      if (lenVal) lenVal.textContent = this.config.forearmLength + ' cm';
      
      const angleVal = document.getElementById('ch-angle-val');
      if (angleVal) angleVal.textContent = this.config.releaseAngle + '°';

      const actuatorLevelLabel = document.getElementById('ch-actuator-level-label');
      if (actuatorLevelLabel) {
        const actUnit = this.config.actuatorId === 'elastic' ? 'Bands' : 'x 100g';
        actuatorLevelLabel.innerHTML = `<strong>Actuator Power:</strong> ${this.config.actuatorLevel} ${actUnit}`;
      }
    },

    updateLevelSelectorsUI: function() {
      for (let i = 1; i <= 4; i++) {
        const tab = document.getElementById(`ch-lvl-tab-${i}`);
        if (tab) {
          if (i <= this.unlockedLevelsCount) {
            tab.classList.remove('locked');
            tab.querySelector('.lock-icon')?.classList.add('hidden');
          } else {
            tab.classList.add('locked');
            tab.querySelector('.lock-icon')?.classList.remove('hidden');
          }
        }
      }
    },

    selectLevel: function(levelIdx) {
      this.activeLevelIdx = levelIdx;
      
      // Update tab active classes
      for (let i = 0; i < 4; i++) {
        const tab = document.getElementById(`ch-lvl-tab-${i+1}`);
        if (tab) {
          if (i === levelIdx) {
            tab.classList.add('active-tab');
          } else {
            tab.classList.remove('active-tab');
          }
        }
      }

      this.resetLevel();
      this.loadLevelParameters(levelIdx);
      this.updateChallengeValues();
    },

    loadLevelParameters: function(levelIdx) {
      const lvl = this.levels[levelIdx];
      
      // Update headers
      const title = document.getElementById('ch-lvl-title');
      if (title) title.textContent = lvl.name;

      const desc = document.getElementById('ch-lvl-desc');
      if (desc) desc.innerHTML = lvl.description;

      const goal = document.getElementById('ch-lvl-goal-box');
      if (goal) {
        let budgetStr = `Budget limit: <strong>${lvl.budget} credits</strong>`;
        let weightStr = lvl.weightLimit === Infinity ? "No weight restrictions" : `Max assembly weight: <strong>${lvl.weightLimit} grams</strong>`;
        
        goal.innerHTML = `
          <div class="flex flex-col gap-1">
            <span class="text-teal-400 font-bold uppercase tracking-wide text-[10px]">Criteria</span>
            <span class="font-semibold">${lvl.instructions}</span>
            <span class="text-slate-400 text-[10px]">${budgetStr} &middot; ${weightStr}</span>
          </div>
        `;
      }

      // Draw SVG target zones
      const targetZoneSvg = document.getElementById('ch-svg-target');
      if (targetZoneSvg) {
        if (lvl.targetMin > 0.1 && lvl.targetMax < 90) {
          targetZoneSvg.setAttribute('opacity', '1');
          
          // Scale: 1m = 35px
          // Start point is pivot X=200
          const minX = 200 + (lvl.targetMin * 35.0);
          const maxX = 200 + (lvl.targetMax * 35.0);
          const width = maxX - minX;

          targetZoneSvg.setAttribute('x', minX.toString());
          targetZoneSvg.setAttribute('width', width.toString());
          
          // Label target text
          const targetLabel = document.getElementById('ch-svg-target-label');
          if (targetLabel) {
            targetLabel.setAttribute('x', (minX + width / 2).toString());
            targetLabel.textContent = `TARGET: ${lvl.targetMin}-${lvl.targetMax}m`;
          }
        } else {
          // No target, Stage 4 tournament
          targetZoneSvg.setAttribute('opacity', '0');
          const targetLabel = document.getElementById('ch-svg-target-label');
          if (targetLabel) targetLabel.textContent = 'TOURNAMENT OPEN TRIAL';
        }
      }
    },

    resetLevel: function() {
      this.isLaunching = false;
      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
      }

      const trace = document.getElementById('ch-trace-path');
      if (trace) trace.setAttribute('d', '');

      const ball = document.getElementById('ch-svg-ball');
      if (ball) {
        ball.setAttribute('cx', '0');
        ball.setAttribute('cy', '0');
        ball.setAttribute('opacity', '0');
      }

      const innerBall = document.getElementById('ch-svg-inner-ball');
      if (innerBall) innerBall.setAttribute('opacity', '1');

      const crack = document.getElementById('ch-svg-crack');
      if (crack) crack.setAttribute('opacity', '0');

      const outcome = document.getElementById('ch-outcome-card');
      if (outcome) outcome.classList.add('hidden');

      this.toggleChallengeInputs(false);
      this.updateLeaderboardUI();
    },

    toggleChallengeInputs: function(disabled) {
      const inputs = [
        'ch-forearm-length',
        'ch-release-angle',
        'ch-material',
        'ch-actuator-type',
        'ch-actuator-level',
        'ch-joint-type',
        'ch-base-type',
        'ch-pivot-pos',
        'ch-launch-btn',
        'ch-reset-btn'
      ];
      inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = disabled;
      });
    },

    updateChallengeValues: function() {
      this.readInputs();

      const material = window.BioParts.materials[this.config.materialId];
      const actuatorType = window.BioParts.actuators[this.config.actuatorId];
      const actuator = actuatorType.types[this.config.actuatorLevel - 1];
      const joint = window.BioParts.joints[this.config.jointId];
      const base = window.BioParts.bases[this.config.baseId];
      
      const totalCost = material.cost + actuator.cost + joint.cost + base.cost;
      const result = window.BioPhysics.calculateLaunch(this.config);

      const lvl = this.levels[this.activeLevelIdx];

      // Compute pass/fail against limits up front, then update the UI with guards.
      const overBudget = totalCost > lvl.budget;
      const overWeight = lvl.weightLimit !== Infinity && result.totalWeight > lvl.weightLimit;

      const launchBtn = document.getElementById('ch-launch-btn');
      const budgetWarn = document.getElementById('ch-budget-warning');
      const weightWarn = document.getElementById('ch-weight-warning');

      // Launch is allowed only when within both budget and weight limits.
      if (launchBtn) launchBtn.disabled = (overBudget || overWeight);
      if (budgetWarn) budgetWarn.classList.toggle('hidden', !overBudget);
      if (weightWarn) weightWarn.classList.toggle('hidden', !overWeight);

      // Cost render
      const costEl = document.getElementById('ch-stat-cost');
      if (costEl) {
        costEl.innerHTML = `${totalCost} / ${lvl.budget} <span class="text-[10px] text-slate-400">cr</span>`;
        costEl.className = overBudget ? 'font-bold text-rose-500' : 'font-bold text-sky-400';
      }

      // Weight render
      const weightEl = document.getElementById('ch-stat-weight');
      if (weightEl) {
        if (lvl.weightLimit === Infinity) {
          weightEl.innerHTML = `${result.totalWeight} <span class="text-[10px] text-slate-400">g</span>`;
          weightEl.className = 'font-bold text-sky-400';
        } else {
          weightEl.innerHTML = `${result.totalWeight} / ${lvl.weightLimit} <span class="text-[10px] text-slate-400">g</span>`;
          weightEl.className = overWeight ? 'font-bold text-rose-500' : 'font-bold text-emerald-400';
        }
      }

      // Stress Forecast
      const forceBar = document.getElementById('ch-stress-fill');
      const forceText = document.getElementById('ch-stress-text');
      if (forceBar && forceText) {
        const percent = Math.min(100, (result.appliedForce / result.maxForceLimit) * 100);
        forceBar.style.width = percent + '%';
        if (result.snapped) {
          forceBar.className = 'h-full bg-rose-600 transition-all';
          forceText.innerHTML = `Forecast: arm will SNAP — stress over limit!`;
          forceText.className = 'slider-hint text-rose-500 font-bold';
        } else if (percent > 75) {
          forceBar.className = 'h-full bg-amber-500 transition-all';
          forceText.innerHTML = `High bending load — stress at ${Math.round(percent)}%`;
          forceText.className = 'slider-hint text-amber-400';
        } else {
          forceBar.className = 'h-full bg-emerald-500 transition-all';
          forceText.innerHTML = `Structure stable — stress at ${Math.round(percent)}%`;
          forceText.className = 'slider-hint text-emerald-400';
        }
      }

      this.drawArmStaticChallenge();
    },

    drawArmStaticChallenge: function() {
      if (this.isLaunching) return;

      const forearmEl = document.getElementById('ch-svg-forearm');
      const pivotEl = document.getElementById('ch-svg-pivot-group');
      const elasticEl = document.getElementById('ch-svg-elastic');
      const cwEl = document.getElementById('ch-svg-counterweight');
      const cupBallEl = document.getElementById('ch-svg-cup-ball-group');
      const baseEl = document.getElementById('ch-svg-base');

      const len = this.config.forearmLength;
      const material = window.BioParts.materials[this.config.materialId];

      if (baseEl) {
        baseEl.setAttribute('fill', this.config.baseId === 'heavy' ? '#334155' : '#64748b');
        baseEl.setAttribute('height', this.config.baseId === 'heavy' ? '25' : '15');
        baseEl.setAttribute('y', this.config.baseId === 'heavy' ? '280' : '290');
      }

      const pxLen = (len / 50.0) * 160 + 40;
      const startAngle = -40;

      if (forearmEl) {
        forearmEl.setAttribute('stroke', material.color);
        const strokeW = this.config.materialId === 'cardboard' ? '8' : (this.config.materialId === 'dowel' ? '12' : '18');
        forearmEl.setAttribute('stroke-width', strokeW);
        forearmEl.setAttribute('x2', pxLen.toString());
      }

      if (pivotEl) {
        pivotEl.setAttribute('transform', `translate(200, 220) rotate(${startAngle})`);
      }

      if (cupBallEl) {
        cupBallEl.setAttribute('transform', `translate(${pxLen}, 0)`);
      }

      // Draw Actuators
      if (this.config.actuatorId === 'elastic') {
        if (cwEl) cwEl.setAttribute('opacity', '0');
        if (elasticEl) {
          elasticEl.setAttribute('opacity', '0.85');
          const midX = 200 + Math.cos(startAngle * Math.PI / 180) * (pxLen / 2);
          const midY = 220 + Math.sin(startAngle * Math.PI / 180) * (pxLen / 2);
          elasticEl.setAttribute('d', `M 185 270 Q 185 240, ${midX} ${midY}`);
          elasticEl.setAttribute('stroke', '#a21caf');
          elasticEl.setAttribute('stroke-width', (2 + this.config.actuatorLevel * 2).toString());
        }
      } else {
        if (elasticEl) elasticEl.setAttribute('opacity', '0');
        if (cwEl) {
          cwEl.setAttribute('opacity', '1');
          const cwRadius = 8 + this.config.actuatorLevel * 3;
          const backX = -30;
          const backY = 0;
          
          const circle = cwEl.querySelector('circle');
          const rod = cwEl.querySelector('line');
          if (circle) {
            circle.setAttribute('cx', backX.toString());
            circle.setAttribute('cy', backY.toString());
            circle.setAttribute('r', cwRadius.toString());
            circle.setAttribute('fill', '#f59e0b');
          }
          if (rod) {
            rod.setAttribute('x2', backX.toString());
            rod.setAttribute('y2', backY.toString());
            rod.setAttribute('stroke-width', '4');
            rod.setAttribute('stroke', '#cbd5e1');
          }
        }
      }

      const jointDot = document.getElementById('ch-svg-joint-dot');
      if (jointDot) {
        jointDot.setAttribute('fill', this.config.jointId === 'bearing' ? '#67e8f9' : '#94a3b8');
      }
    },

    launchChallengeArm: function() {
      if (this.isLaunching) return;
      this.isLaunching = true;
      this.toggleChallengeInputs(true);

      const self = this;
      const result = window.BioPhysics.calculateLaunch(this.config);

      const pivotEl = document.getElementById('ch-svg-pivot-group');
      const crackEl = document.getElementById('ch-svg-crack');
      const ballEl = document.getElementById('ch-svg-ball');
      const tracePath = document.getElementById('ch-trace-path');

      const startAngle = -40;
      const finalReleaseAngle = -parseFloat(this.config.releaseAngle);
      const pxLen = (this.config.forearmLength / 50.0) * 160 + 40;

      let frame = 0;
      const duration = 20;

      if (tracePath) tracePath.setAttribute('d', '');
      if (ballEl) {
        ballEl.setAttribute('opacity', '1');
        ballEl.setAttribute('cx', '0');
        ballEl.setAttribute('cy', '0');
      }

      const arena = document.getElementById('ch-canvas');
      if (arena) arena.classList.remove('shake-anim');

      function animateSwing() {
        frame++;

        if (result.snapped && frame >= duration / 2) {
          if (pivotEl) {
            pivotEl.setAttribute('transform', `translate(200, 220) rotate(${-15})`);
          }
          if (crackEl) {
            crackEl.setAttribute('opacity', '1');
            crackEl.setAttribute('transform', `translate(${pxLen / 2}, 0)`);
          }
          if (arena) arena.classList.add('shake-anim');
          
          animateBallDrop(200 + Math.cos(-15 * Math.PI / 180) * pxLen, 220 + Math.sin(-15 * Math.PI / 180) * pxLen);
          self.evaluateResult(result);
          return;
        }

        if (frame <= duration) {
          const progress = frame / duration;
          const currentAngle = startAngle + (finalReleaseAngle - startAngle) * progress;
          
          if (pivotEl) {
            pivotEl.setAttribute('transform', `translate(200, 220) rotate(${currentAngle})`);
          }

          if (self.config.actuatorId === 'elastic') {
            const elasticEl = document.getElementById('ch-svg-elastic');
            if (elasticEl) {
              const currentRad = currentAngle * Math.PI / 180;
              const midX = 200 + Math.cos(currentRad) * (pxLen / 2);
              const midY = 220 + Math.sin(currentRad) * (pxLen / 2);
              elasticEl.setAttribute('d', `M 185 270 Q 185 240, ${midX} ${midY}`);
            }
          }

          self.animationFrameId = requestAnimationFrame(animateSwing);
        } else {
          if (pivotEl) {
            pivotEl.setAttribute('transform', `translate(200, 220) rotate(${finalReleaseAngle})`);
          }
          animateBallFlight();
        }
      }

      function animateBallDrop(startX, startY) {
        let t = 0;
        const g = 0.5;
        let ballY = startY;
        let ballX = startX;

        function drop() {
          t++;
          ballY += t * g;
          const globalBall = document.getElementById('ch-svg-ball');
          if (globalBall) {
            globalBall.setAttribute('cx', ballX.toString());
            globalBall.setAttribute('cy', Math.min(300, ballY).toString());
          }

          if (ballY < 300) {
            self.animationFrameId = requestAnimationFrame(drop);
          } else {
            self.isLaunching = false;
            self.toggleChallengeInputs(false);
          }
        }
        
        const innerBall = document.getElementById('ch-svg-inner-ball');
        if (innerBall) innerBall.setAttribute('opacity', '0');
        
        drop();
      }

      function animateBallFlight() {
        const trajectory = result.trajectory;
        if (!trajectory || trajectory.length === 0) {
          self.isLaunching = false;
          self.toggleChallengeInputs(false);
          return;
        }

        const innerBall = document.getElementById('ch-svg-inner-ball');
        if (innerBall) innerBall.setAttribute('opacity', '0');

        let ptIndex = 0;
        let traceD = '';

        function flight() {
          if (ptIndex < trajectory.length) {
            const pt = trajectory[ptIndex];
            
            const releaseRad = (finalReleaseAngle * Math.PI) / 180;
            const tipStartX = 200 + Math.cos(releaseRad) * pxLen;
            const tipStartY = 220 + Math.sin(releaseRad) * pxLen;

            const mapX = tipStartX + (pt.x * 35.0);
            const mapY = tipStartY - (pt.y * 35.0);
            
            if (ballEl) {
              ballEl.setAttribute('cx', mapX.toString());
              ballEl.setAttribute('cy', Math.min(300, mapY).toString());
            }

            if (ptIndex === 0) {
              traceD = `M ${mapX} ${mapY}`;
            } else {
              traceD += ` L ${mapX} ${mapY}`;
            }
            if (tracePath) tracePath.setAttribute('d', traceD);

            ptIndex++;
            self.animationFrameId = requestAnimationFrame(flight);
          } else {
            self.isLaunching = false;
            self.toggleChallengeInputs(false);
            self.evaluateResult(result);
          }
        }

        flight();
      }

      animateSwing();
    },

    evaluateResult: function(result) {
      const card = document.getElementById('ch-outcome-card');
      const title = document.getElementById('ch-outcome-title');
      const text = document.getElementById('ch-outcome-text');
      const action = document.getElementById('ch-outcome-action');

      if (!card || !title || !text || !action) return;

      const lvl = this.levels[this.activeLevelIdx];
      const teamName = window.BioStorage.getTeamName();
      
      // Calculate costs
      const material = window.BioParts.materials[this.config.materialId];
      const actuatorType = window.BioParts.actuators[this.config.actuatorId];
      const actuator = actuatorType.types[this.config.actuatorLevel - 1];
      const joint = window.BioParts.joints[this.config.jointId];
      const base = window.BioParts.bases[this.config.baseId];
      const totalCost = material.cost + actuator.cost + joint.cost + base.cost;

      let isSuccess = false;
      card.className = 'outcome-card'; // reset classes

      if (result.snapped) {
        card.classList.add('danger-alert');
        title.innerHTML = `<svg aria-hidden="true"><use href="#ic-alert"/></svg> Mechanical Breakage!`;
        text.innerHTML = `Your forearm snapped! Decrease actuator power or choose a stronger material like Wooden Dowel or PVC Pipe.`;
        action.innerHTML = `<button class="btn-soft" onclick="BioChallenge.resetLevel()">Adjust Design</button>`;
      } else {
        // Did we hit the distance bounds?
        const hitDistance = result.distance >= lvl.targetMin && result.distance <= lvl.targetMax;
        
        // Did we meet weight and budget requirements?
        const hitBudget = totalCost <= lvl.budget;
        const hitWeight = result.totalWeight <= lvl.weightLimit;

        if (hitDistance && hitBudget && hitWeight) {
          isSuccess = true;
          card.classList.add('success-alert');
          title.innerHTML = `<svg aria-hidden="true"><use href="#ic-trophy"/></svg> Success! Criteria met.`;
          
          let congrats = `Fantastic throw! You hit <strong>${result.distance}m</strong> (Target: ${lvl.targetMin}-${lvl.targetMax}m).<br>`;
          if (this.activeLevelIdx === 2) {
            congrats += `Total weight was only <strong>${result.totalWeight}g</strong> and spent only <strong>${totalCost} credits</strong>!`;
          }
          text.innerHTML = congrats;

          // Unlock Badge logic
          this.triggerBadgeUnlocks(result, totalCost);

          // Submit Tournament Scores
          if (this.activeLevelIdx === 3) {
            // Level 4 distance registers on Leaderboard
            window.BioStorage.submitScore(teamName, 4, result.distance * 10, result.distance, this.config);
            this.updateLeaderboardUI();
          }

          // Advance logic
          if (this.activeLevelIdx < 3) {
            action.innerHTML = `
              <button class="btn-primary" onclick="BioChallenge.startQuizGate()">
                <svg aria-hidden="true"><use href="#ic-key"/></svg> Answer the Knowledge Gate
              </button>
            `;
          } else {
            // Level 4 champion completion
            action.innerHTML = `
              <div class="flex flex-col gap-2 items-start">
                <span class="text-teal-400 font-bold">Tournament spec complete!</span>
                <button class="btn-primary" onclick="BioChallenge.showChampionSummary()">
                  <svg aria-hidden="true"><use href="#ic-ruler"/></svg> View Final Build Specifications
                </button>
              </div>
            `;
          }
        } else {
          // Missed target or limit
          card.classList.add('warning-alert');
          title.innerHTML = `<svg aria-hidden="true"><use href="#ic-target"/></svg> Target missed — adjust and retry`;
          
          let failReason = `You threw <strong>${result.distance}m</strong>. `;
          if (!hitDistance) {
            failReason += `You need to land between <strong>${lvl.targetMin}m and ${lvl.targetMax}m</strong>. `;
          }
          if (!hitWeight) {
            failReason += `Your assembly weighs <strong>${result.totalWeight}g</strong>, exceeding the ${lvl.weightLimit}g limit. `;
          }
          if (!hitBudget) {
            failReason += `You spent <strong>${totalCost} credits</strong>, which is over the ${lvl.budget} limit. `;
          }
          
          text.innerHTML = failReason + "<br>Tweak your sliders to align your design parameters!";
          action.innerHTML = `<button class="btn-soft" onclick="BioChallenge.resetLevel()">Try Again</button>`;
        }
      }

      card.classList.remove('hidden');
    },

    triggerBadgeUnlocks: function(result, cost) {
      const teamName = window.BioStorage.getTeamName();
      
      // Materials Master: Win without a snap
      if (window.BioStorage.unlockBadge('materials_master')) {
        this.toastBadge('Materials Master', 'Designed a launch rig that held together under load!');
      }

      // Sharpshooter: Hit exact center (e.g. margin < 0.15m of target center)
      const lvl = this.levels[this.activeLevelIdx];
      if (this.activeLevelIdx === 1) { // Stage 2 accuracy
        const targetCenter = (lvl.targetMin + lvl.targetMax) / 2;
        const diff = Math.abs(result.distance - targetCenter);
        if (diff <= 0.15 && window.BioStorage.unlockBadge('sharpshooter')) {
          this.toastBadge('Sharpshooter', 'Hit the very centre of the target zone!');
        }
      }

      // Budget Boss: Finish Stage 3 with leftover credits (budget limit 60, under 45)
      if (this.activeLevelIdx === 2 && cost <= 45) {
        if (window.BioStorage.unlockBadge('budget_boss')) {
          this.toastBadge('Budget Boss', 'Solved Stage 3 well under the credit budget!');
        }
      }

      // Champion: Distance in tournament exceeds 12m
      if (this.activeLevelIdx === 3 && result.distance >= 12.0) {
        if (window.BioStorage.unlockBadge('champion')) {
          this.toastBadge('Tournament Champion', 'Threw a legendary tournament distance over 12 m!');
        }
      }

      this.renderBadgesOnHome();
    },

    toastBadge: function(name, desc) {
      const container = document.getElementById('badge-toast-container');
      if (!container) return;

      const toast = document.createElement('div');
      toast.className = 'badge-toast flex items-center gap-3';
      toast.innerHTML = `
        <span class="badge-glyph" aria-hidden="true"><svg><use href="#ic-medal"/></svg></span>
        <div>
          <div class="font-bold text-teal-400">Badge unlocked: ${name}</div>
          <div class="text-xs text-slate-300">${desc}</div>
        </div>
      `;
      container.appendChild(toast);
      
      setTimeout(() => {
        toast.classList.add('opacity-0', 'transition-all', 'duration-500');
        setTimeout(() => toast.remove(), 500);
      }, 5000);
    },

    renderBadgesOnHome: function() {
      const unlocked = window.BioStorage.getUnlockedBadges();
      
      const badgeList = [
        { id: 'anatomist', name: 'Anatomist', icon: 'ic-brain', desc: 'Passed all biology knowledge gates.' },
        { id: 'materials_master', name: 'Materials Master', icon: 'ic-arm', desc: 'No material failure on a success.' },
        { id: 'sharpshooter', name: 'Sharpshooter', icon: 'ic-target', desc: 'Hit dead-centre of a target zone.' },
        { id: 'budget_boss', name: 'Budget Boss', icon: 'ic-zap', desc: 'Optimised Stage 3 well under budget.' },
        { id: 'champion', name: 'Tournament Champion', icon: 'ic-trophy', desc: 'Threw over 12 m in the finals.' }
      ];

      const elements = ['home-badges-grid', 'ch-badges-grid'];

      elements.forEach(gridId => {
        const grid = document.getElementById(gridId);
        if (!grid) return;

        let html = '';
        badgeList.forEach(b => {
          const active = unlocked.includes(b.id);
          const iconRef = active ? b.icon : 'ic-lock';
          html += `
            <div class="badge-item ${active ? 'badge-on' : 'badge-off'}">
              <span class="badge-glyph" aria-hidden="true"><svg><use href="#${iconRef}"/></svg></span>
              <div class="badge-text">
                <div class="badge-name">${b.name}</div>
                <div class="badge-desc">${b.desc}</div>
              </div>
            </div>
          `;
        });
        grid.innerHTML = html;
      });
    },

    // --- Quiz Gate Modal Logic ---
    currentQuizQuestion: null,

    startQuizGate: function() {
      this.currentQuizQuestion = window.BioQuiz.getRandomQuestion();
      const q = this.currentQuizQuestion.data;

      // Fill modal contents
      const qText = document.getElementById('quiz-question-text');
      if (qText) qText.textContent = q.question;

      const optionsDiv = document.getElementById('quiz-options-container');
      if (optionsDiv) {
        let html = '';
        q.options.forEach((opt, idx) => {
          html += `
            <label class="quiz-option-label p-3 bg-slate-800 border border-slate-700 hover:border-sky-400 hover:bg-slate-750 rounded-lg flex items-center gap-3 cursor-pointer transition-all">
              <input type="radio" name="quiz-opt" value="${idx}" class="accent-sky-400">
              <span class="text-sm text-slate-200">${opt}</span>
            </label>
          `;
        });
        optionsDiv.innerHTML = html;
      }

      // Hide response box, enable submit
      document.getElementById('quiz-feedback-box').classList.add('hidden');
      const submitBtn = document.getElementById('quiz-submit-btn');
      submitBtn.disabled = false;
      submitBtn.classList.remove('hidden');
      submitBtn.textContent = 'Submit Answer';
      document.getElementById('quiz-advance-btn').classList.add('hidden');

      // Open Modal
      document.getElementById('quiz-modal').classList.remove('hidden');
    },

    submitQuizAnswer: function() {
      const selected = document.querySelector('input[name="quiz-opt"]:checked');
      if (!selected) {
        alert("Please select one multiple-choice option to continue!");
        return;
      }

      const val = parseInt(selected.value);
      const questionIdx = this.currentQuizQuestion.questionIndex;

      const result = window.BioQuiz.checkAnswer(questionIdx, val);

      const feedbackBox = document.getElementById('quiz-feedback-box');
      const feedbackTitle = document.getElementById('quiz-feedback-title');
      const feedbackText = document.getElementById('quiz-feedback-text');

      const submitBtn = document.getElementById('quiz-submit-btn');
      const advBtn = document.getElementById('quiz-advance-btn');
      const nextLvlCount = this.activeLevelIdx + 2; // beating stage N unlocks stage N+1

      feedbackBox.className = 'p-3 rounded-lg'; // reset
      feedbackText.textContent = result.explanation;
      feedbackBox.classList.remove('hidden');

      if (result.correct) {
        feedbackBox.classList.add('success-alert');
        feedbackTitle.innerHTML = `<svg aria-hidden="true"><use href="#ic-check"/></svg> Correct!`;

        // Unlock the next stage ONLY on a correct answer.
        if (nextLvlCount > this.unlockedLevelsCount) {
          this.unlockedLevelsCount = nextLvlCount;
          localStorage.setItem('biolaunch_unlocked_levels', nextLvlCount);
          this.updateLevelSelectorsUI();
        }

        // Anatomist badge once all gates have been passed.
        if (nextLvlCount >= 4 && window.BioStorage.unlockBadge('anatomist')) {
          this.toastBadge('Anatomist', 'Passed every biology knowledge gate!');
        }
        this.renderBadgesOnHome();

        // Swap Submit -> Advance.
        if (submitBtn) submitBtn.classList.add('hidden');
        if (advBtn) {
          advBtn.classList.remove('hidden');
          advBtn.textContent = `Unlock Stage ${nextLvlCount} →`;
          advBtn.onclick = function() {
            document.getElementById('quiz-modal').classList.add('hidden');
            BioChallenge.selectLevel(BioChallenge.activeLevelIdx + 1);
          };
        }
      } else {
        // Wrong answer: NO unlock. Reveal the correct answer and let them try again.
        feedbackBox.classList.add('danger-alert');
        feedbackTitle.innerHTML = `<svg aria-hidden="true"><use href="#ic-x"/></svg> Not quite. Correct answer: ${result.correctOptionText}`;
        if (advBtn) advBtn.classList.add('hidden');
        if (submitBtn) {
          submitBtn.classList.remove('hidden');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Try Again';
        }
      }
    },

    showChampionSummary: function() {
      const summaryModal = document.getElementById('champion-summary-modal');
      const summarySpecs = document.getElementById('champion-specs');
      if (!summaryModal || !summarySpecs) return;

      const mat = window.BioParts.materials[this.config.materialId];
      const act = window.BioParts.actuators[this.config.actuatorId];
      const actSpec = act.types[this.config.actuatorLevel - 1].name;
      const joint = window.BioParts.joints[this.config.jointId];
      const base = window.BioParts.bases[this.config.baseId];

      const result = window.BioPhysics.calculateLaunch(this.config);

      summarySpecs.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div class="goal-box">
            <span class="text-teal-400 font-bold block mb-2 uppercase tracking-wide text-[10px]">Lever Configuration</span>
            <div>Forearm material: <strong>${mat.name}</strong></div>
            <div>Forearm length: <strong>${this.config.forearmLength} cm</strong></div>
            <div>Pivot position: <strong>${this.config.pivotPosition}</strong></div>
          </div>
          <div class="goal-box">
            <span class="text-teal-400 font-bold block mb-2 uppercase tracking-wide text-[10px]">Muscle / Power System</span>
            <div>Actuator: <strong>${act.name}</strong></div>
            <div>Power level: <strong>${actSpec}</strong></div>
            <div>Release angle: <strong>${this.config.releaseAngle}°</strong></div>
          </div>
          <div class="goal-box">
            <span class="text-teal-400 font-bold block mb-2 uppercase tracking-wide text-[10px]">Frame &amp; Support</span>
            <div>Joint: <strong>${joint.name}</strong></div>
            <div>Anchor: <strong>${base.name}</strong></div>
          </div>
          <div class="goal-box" style="border-color:var(--primary-bright)">
            <span class="text-teal-400 font-bold block mb-2 uppercase tracking-wide text-[10px]">Champion Performance</span>
            <div>Final distance: <strong class="text-emerald-400">${result.distance} m</strong></div>
            <div>Rig weight: <strong>${result.totalWeight} g</strong></div>
          </div>
        </div>
      `;

      summaryModal.classList.remove('hidden');
    },

    updateLeaderboardUI: function() {
      const tbody = document.getElementById('leaderboard-tbody');
      if (!tbody) return;

      const scores = window.BioStorage.getLeaderboard();
      if (scores.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center italic text-slate-400 text-xs py-4">No scores registered yet. Claim the tournament trials!</td></tr>`;
        return;
      }

      let html = '';
      scores.forEach((s, idx) => {
        // Guard against stale / unknown saved configs so the whole board doesn't crash.
        const cfg = s.config || {};
        const mat = window.BioParts.materials[cfg.materialId];
        const act = window.BioParts.actuators[cfg.actuatorId];
        if (!mat || !act) return;

        const rankClass = idx === 0 ? 'rank-1' : (idx === 1 ? 'rank-2' : (idx === 2 ? 'rank-3' : ''));

        html += `
          <tr class="text-xs">
            <td class="font-black ${rankClass}">${idx + 1}</td>
            <td class="font-bold text-sky-400">${s.teamName}</td>
            <td class="text-slate-300">${mat.name} ${cfg.forearmLength}cm · power ${cfg.actuatorLevel}</td>
            <td class="font-black text-emerald-400 text-right">${s.distance} m</td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
    }
  };

  // Export to global scope
  window.BioChallenge = BioChallenge;

})(window);
