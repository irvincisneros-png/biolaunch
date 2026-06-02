/**
 * BioLaunch - Mode A: Design Lab (Free-Play Sandbox)
 * Provides interactive sliders, real-time visual forearm scaling, stress forecasting,
 * launch animations, trajectory plots, and printable spec sheets.
 */
(function(window) {
  'use strict';

  const BioDesignLab = {
    // Current design settings
    config: {
      forearmLength: 30,     // cm
      pivotPosition: 'normal',// short, normal, long
      actuatorId: 'elastic', // elastic, counterweight
      actuatorLevel: 3,      // 1 to 5
      materialId: 'dowel',   // cardboard, dowel, pvc
      jointId: 'standard',   // standard, bearing
      baseId: 'clamp',       // clamp, heavy
      releaseAngle: 45       // degrees
    },

    animationFrameId: null,
    isLaunching: false,

    init: function() {
      this.bindEvents();
      this.resetLabState();
      this.updateSimulationValues();
    },

    bindEvents: function() {
      const self = this;

      // Inputs change listeners
      const inputs = [
        'lab-forearm-length',
        'lab-release-angle',
        'lab-material',
        'lab-actuator-type',
        'lab-actuator-level',
        'lab-joint-type',
        'lab-base-type',
        'lab-pivot-pos'
      ];

      inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('input', function() {
            self.readInputs();
            self.updateSimulationValues();
          });
        }
      });

      // Launch button
      const launchBtn = document.getElementById('lab-launch-btn');
      if (launchBtn) {
        launchBtn.addEventListener('click', function() {
          self.launchArm();
        });
      }

      // Save design button
      const saveBtn = document.getElementById('lab-save-btn');
      if (saveBtn) {
        saveBtn.addEventListener('click', function() {
          self.saveCurrentDesign();
        });
      }

      // Reset button
      const resetBtn = document.getElementById('lab-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function() {
          self.resetSliders();
        });
      }
    },

    resetLabState: function() {
      this.isLaunching = false;
      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
      }
      
      const canvas = document.getElementById('lab-canvas');
      if (canvas) {
        // Clear trajectory trace paths
        const trace = document.getElementById('lab-trace-path');
        if (trace) trace.setAttribute('d', '');
        
        // Reset ball to starting cup
        const ball = document.getElementById('lab-svg-ball');
        if (ball) {
          ball.setAttribute('cx', '0');
          ball.setAttribute('cy', '0');
          ball.setAttribute('opacity', '0');
        }
      }

      // Clear outcome display
      const card = document.getElementById('lab-outcome-card');
      if (card) {
        card.classList.add('hidden');
        card.className = 'outcome-card hidden';
      }

      // Re-enable input fields
      this.toggleInputs(false);
      this.updateSavedDesignsList();
    },

    resetSliders: function() {
      // Revert to middle values
      document.getElementById('lab-forearm-length').value = 30;
      document.getElementById('lab-release-angle').value = 45;
      document.getElementById('lab-material').value = 'dowel';
      document.getElementById('lab-actuator-type').value = 'elastic';
      document.getElementById('lab-actuator-level').value = 3;
      document.getElementById('lab-joint-type').value = 'standard';
      document.getElementById('lab-base-type').value = 'clamp';
      document.getElementById('lab-pivot-pos').value = 'normal';

      this.readInputs();
      this.resetLabState();
      this.updateSimulationValues();
    },

    toggleInputs: function(disabled) {
      const inputs = [
        'lab-forearm-length',
        'lab-release-angle',
        'lab-material',
        'lab-actuator-type',
        'lab-actuator-level',
        'lab-joint-type',
        'lab-base-type',
        'lab-pivot-pos',
        'lab-launch-btn',
        'lab-reset-btn'
      ];
      inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = disabled;
      });
    },

    readInputs: function() {
      this.config.forearmLength = parseFloat(document.getElementById('lab-forearm-length').value);
      this.config.releaseAngle = parseFloat(document.getElementById('lab-release-angle').value);
      this.config.materialId = document.getElementById('lab-material').value;
      this.config.actuatorId = document.getElementById('lab-actuator-type').value;
      this.config.actuatorLevel = parseInt(document.getElementById('lab-actuator-level').value);
      this.config.jointId = document.getElementById('lab-joint-type').value;
      this.config.baseId = document.getElementById('lab-base-type').value;
      this.config.pivotPosition = document.getElementById('lab-pivot-pos').value;

      // Update text sliders numbers
      const lenVal = document.getElementById('lab-len-val');
      if (lenVal) lenVal.textContent = this.config.forearmLength + ' cm';
      
      const angleVal = document.getElementById('lab-angle-val');
      if (angleVal) angleVal.textContent = this.config.releaseAngle + '°';

      // Update actuator slider text
      const actuatorLevelLabel = document.getElementById('lab-actuator-level-label');
      if (actuatorLevelLabel) {
        const actName = this.config.actuatorId === 'elastic' ? 'Rubber Band Tension' : 'Counterweight Mass';
        const actUnit = this.config.actuatorId === 'elastic' ? 'Bands' : 'x 100g';
        actuatorLevelLabel.innerHTML = `<strong>Actuator Power:</strong> ${this.config.actuatorLevel} ${actUnit}`;
      }
    },

    /**
     * Dry-runs the physics to display real-time specs and stress forecasting
     */
    updateSimulationValues: function() {
      this.readInputs();
      
      // Calculate costs and weights
      const material = window.BioParts.materials[this.config.materialId];
      const actuatorType = window.BioParts.actuators[this.config.actuatorId];
      const actuator = actuatorType.types[this.config.actuatorLevel - 1];
      const joint = window.BioParts.joints[this.config.jointId];
      const base = window.BioParts.bases[this.config.baseId];

      const materialCost = material.cost;
      const actuatorCost = actuator.cost;
      const jointCost = joint.cost;
      const baseCost = base.cost;
      const totalCost = materialCost + actuatorCost + jointCost + baseCost;

      // Run dry physics
      const result = window.BioPhysics.calculateLaunch(this.config);

      // Render Cost & Weight indicators
      const costEl = document.getElementById('lab-stat-cost');
      if (costEl) costEl.innerHTML = `${totalCost} <span class="text-xs text-slate-400">credits</span>`;
      
      const weightEl = document.getElementById('lab-stat-weight');
      if (weightEl) weightEl.innerHTML = `${result.totalWeight} <span class="text-xs text-slate-400">grams</span>`;

      // Visual Stress Bar
      const forceBar = document.getElementById('lab-stress-fill');
      const forceText = document.getElementById('lab-stress-text');
      if (forceBar && forceText) {
        const percent = Math.min(100, (result.appliedForce / result.maxForceLimit) * 100);
        forceBar.style.width = percent + '%';
        
        // Color transition
        if (result.snapped) {
          forceBar.className = 'h-full bg-rose-600 transition-all duration-200';
          forceText.innerHTML = `Forecast: arm will SNAP — load <strong>${Math.round(result.appliedForce)} N</strong> (limit ${result.maxForceLimit} N)`;
          forceText.className = 'slider-hint text-rose-500 font-bold';
        } else if (percent > 75) {
          forceBar.className = 'h-full bg-amber-500 transition-all duration-200';
          forceText.innerHTML = `High bending load — <strong>${Math.round(result.appliedForce)} N</strong> / ${result.maxForceLimit} N`;
          forceText.className = 'slider-hint text-amber-400';
        } else {
          forceBar.className = 'h-full bg-emerald-500 transition-all duration-200';
          forceText.innerHTML = `Structure stable — load <strong>${Math.round(result.appliedForce)} N</strong> / ${result.maxForceLimit} N`;
          forceText.className = 'slider-hint text-emerald-400';
        }
      }

      this.drawArmStatic(result);
    },

    /**
     * Draws the static arm on SVG corresponding to slider inputs
     */
    drawArmStatic: function(result) {
      if (this.isLaunching) return;

      const forearmEl = document.getElementById('lab-svg-forearm');
      const pivotEl = document.getElementById('lab-svg-pivot-group');
      const elasticEl = document.getElementById('lab-svg-elastic');
      const cwEl = document.getElementById('lab-svg-counterweight');
      const cupBallEl = document.getElementById('lab-svg-cup-ball-group');
      const baseEl = document.getElementById('lab-svg-base');

      const len = this.config.forearmLength;
      const material = window.BioParts.materials[this.config.materialId];

      // Update base styling
      if (baseEl) {
        baseEl.setAttribute('fill', this.config.baseId === 'heavy' ? '#334155' : '#64748b');
        baseEl.setAttribute('height', this.config.baseId === 'heavy' ? '25' : '15');
        baseEl.setAttribute('y', this.config.baseId === 'heavy' ? '280' : '290');
      }

      // Scaled Length (e.g. 15cm -> 60px, 50cm -> 200px)
      const pxLen = (len / 50.0) * 160 + 40;

      // Position pivot group (200, 220)
      // Angle the arm backwards to prepare for launch
      const startAngle = -40; // 40 degrees counterclockwise from horizontal
      
      if (forearmEl) {
        forearmEl.setAttribute('stroke', material.color);
        // Vary thickness based on strength / thickness representation
        const strokeW = this.config.materialId === 'cardboard' ? '8' : (this.config.materialId === 'dowel' ? '12' : '18');
        forearmEl.setAttribute('stroke-width', strokeW);
        forearmEl.setAttribute('x2', pxLen.toString());
        forearmEl.setAttribute('stroke-dasharray', '');
      }

      if (pivotEl) {
        pivotEl.setAttribute('transform', `translate(200, 220) rotate(${startAngle})`);
      }

      // Update cup-ball group positioning at tip of arm
      if (cupBallEl) {
        cupBallEl.setAttribute('transform', `translate(${pxLen}, 0)`);
      }

      // Draw Actuators
      if (this.config.actuatorId === 'elastic') {
        if (cwEl) cwEl.setAttribute('opacity', '0');
        if (elasticEl) {
          elasticEl.setAttribute('opacity', '0.85');
          // Stretch band from joint base support (180, 280) to forearm mid-point
          const midX = 200 + Math.cos(startAngle * Math.PI / 180) * (pxLen / 2);
          const midY = 220 + Math.sin(startAngle * Math.PI / 180) * (pxLen / 2);
          elasticEl.setAttribute('d', `M 185 270 Q 185 240, ${midX} ${midY}`);
          elasticEl.setAttribute('stroke', '#a21caf'); // tension violet
          elasticEl.setAttribute('stroke-width', (2 + this.config.actuatorLevel * 2).toString());
        }
      } else {
        // Counterweight
        if (elasticEl) elasticEl.setAttribute('opacity', '0');
        if (cwEl) {
          cwEl.setAttribute('opacity', '1');
          // Draw weight on the opposite side of the arm
          const cwRadius = 8 + this.config.actuatorLevel * 3;
          // Opposite point: extending backwards from pivot
          const backX = -30;
          const backY = 0;
          
          const circle = cwEl.querySelector('circle');
          const rod = cwEl.querySelector('line');
          if (circle) {
            circle.setAttribute('cx', backX.toString());
            circle.setAttribute('cy', backY.toString());
            circle.setAttribute('r', cwRadius.toString());
            circle.setAttribute('fill', '#f59e0b'); // gold heavy weight
          }
          if (rod) {
            rod.setAttribute('x2', backX.toString());
            rod.setAttribute('y2', backY.toString());
            rod.setAttribute('stroke-width', '4');
            rod.setAttribute('stroke', '#cbd5e1');
          }
        }
      }

      // Adjust Joint pivot dot color based on friction
      const jointDot = document.getElementById('lab-svg-joint-dot');
      if (jointDot) {
        jointDot.setAttribute('fill', this.config.jointId === 'bearing' ? '#67e8f9' : '#94a3b8');
      }

      // Hide broken mark
      const crack = document.getElementById('lab-svg-crack');
      if (crack) crack.setAttribute('opacity', '0');
    },

    /**
     * Triggers the launch sequence with full physics-based canvas animations
     */
    launchArm: function() {
      if (this.isLaunching) return;
      this.isLaunching = true;
      this.toggleInputs(true);

      const self = this;
      const result = window.BioPhysics.calculateLaunch(this.config);

      const pivotEl = document.getElementById('lab-svg-pivot-group');
      const crackEl = document.getElementById('lab-svg-crack');
      const ballEl = document.getElementById('lab-svg-ball');
      const tracePath = document.getElementById('lab-trace-path');

      const startAngle = -40;
      // Target release angle in standard SVG coordinates
      const finalReleaseAngle = -parseFloat(this.config.releaseAngle); // Negated since upward in SVG is negative Y
      
      const pxLen = (this.config.forearmLength / 50.0) * 160 + 40;

      let frame = 0;
      const duration = 20; // Number of animation frames for arm swing
      
      // Clear previous traces
      if (tracePath) tracePath.setAttribute('d', '');
      if (ballEl) {
        ballEl.setAttribute('opacity', '1');
        ballEl.setAttribute('cx', '0');
        ballEl.setAttribute('cy', '0');
      }

      // Custom sound-analogue flash
      const arena = document.getElementById('lab-canvas');
      if (arena) {
        arena.classList.remove('shake-anim');
        // trigger reflow
        void arena.offsetWidth;
      }

      function animateSwing() {
        frame++;
        
        if (result.snapped && frame >= duration / 2) {
          // Play SNAPPING animation!
          if (pivotEl) {
            pivotEl.setAttribute('transform', `translate(200, 220) rotate(${-15})`);
          }
          
          if (crackEl) {
            crackEl.setAttribute('opacity', '1');
            crackEl.setAttribute('transform', `translate(${pxLen / 2}, 0)`);
          }
          
          // Flash arena and shake screen
          if (arena) arena.classList.add('shake-anim');
          
          // Ball drops straight down in gravity
          animateBallDrop(200 + Math.cos(-15 * Math.PI / 180) * pxLen, 220 + Math.sin(-15 * Math.PI / 180) * pxLen);
          self.showOutcome(result);
          return;
        }

        if (frame <= duration) {
          // Interpolate angle: startAngle towards release angle
          const progress = frame / duration;
          const currentAngle = startAngle + (finalReleaseAngle - startAngle) * progress;
          
          if (pivotEl) {
            pivotEl.setAttribute('transform', `translate(200, 220) rotate(${currentAngle})`);
          }
          
          // Keep elastic stretching in real-time swing
          if (self.config.actuatorId === 'elastic') {
            const elasticEl = document.getElementById('lab-svg-elastic');
            if (elasticEl) {
              const currentRad = currentAngle * Math.PI / 180;
              const midX = 200 + Math.cos(currentRad) * (pxLen / 2);
              const midY = 220 + Math.sin(currentRad) * (pxLen / 2);
              elasticEl.setAttribute('d', `M 185 270 Q 185 240, ${midX} ${midY}`);
            }
          }

          self.animationFrameId = requestAnimationFrame(animateSwing);
        } else {
          // Arm swing done! Keep arm at release angle
          if (pivotEl) {
            pivotEl.setAttribute('transform', `translate(200, 220) rotate(${finalReleaseAngle})`);
          }
          
          // Now launch ball along the parabolic trajectory path!
          animateBallFlight();
        }
      }

      function animateBallDrop(startX, startY) {
        let t = 0;
        const g = 0.5; // pixel gravity drop speed
        let ballY = startY;
        let ballX = startX;

        function drop() {
          t++;
          ballY += t * g;
          
          // Convert global coordinate back to SVG relative, or move ball globally
          // We can use transform global on the main ball
          const globalBall = document.getElementById('lab-svg-ball');
          if (globalBall) {
            // Absolute coordinates
            globalBall.setAttribute('cx', ballX.toString());
            globalBall.setAttribute('cy', Math.min(300, ballY).toString()); // stop at floor Y=300
          }

          if (ballY < 300) {
            self.animationFrameId = requestAnimationFrame(drop);
          } else {
            self.isLaunching = false;
            self.toggleInputs(false);
          }
        }
        
        // Hide standard cup ball
        const innerBall = document.getElementById('lab-svg-inner-ball');
        if (innerBall) innerBall.setAttribute('opacity', '0');
        
        drop();
      }

      function animateBallFlight() {
        const trajectory = result.trajectory;
        if (!trajectory || trajectory.length === 0) {
          self.isLaunching = false;
          self.toggleInputs(false);
          return;
        }

        // Hide the static ball in the cup
        const innerBall = document.getElementById('lab-svg-inner-ball');
        if (innerBall) innerBall.setAttribute('opacity', '0');

        let ptIndex = 0;
        let traceD = '';

        function flight() {
          if (ptIndex < trajectory.length) {
            const pt = trajectory[ptIndex];
            
            // Map physical coordinate (meters x, meters y) to canvas coordinates (pixels)
            // Pivot is at X=200, Y=220
            // Height table is at Y=220 (approx, launch height starts from table)
            // Ground is at Y=300
            // X-Scale: 1 meter = 40 pixels
            // Y-Scale: 1 meter = 40 pixels (inverted)
            
            // Calculate starting tip absolute position at release
            const releaseRad = (finalReleaseAngle * Math.PI) / 180;
            const tipStartX = 200 + Math.cos(releaseRad) * pxLen;
            const tipStartY = 220 + Math.sin(releaseRad) * pxLen;

            // Offset relative to tip
            const mapX = tipStartX + (pt.x * 35.0);
            const mapY = tipStartY - (pt.y * 35.0); // positive Y is up in physics, down in SVG
            
            if (ballEl) {
              ballEl.setAttribute('cx', mapX.toString());
              ballEl.setAttribute('cy', Math.min(300, mapY).toString()); // Keep above ground (Y=300)
            }

            // Update trajectory path
            if (ptIndex === 0) {
              traceD = `M ${mapX} ${mapY}`;
            } else {
              traceD += ` L ${mapX} ${mapY}`;
            }
            if (tracePath) tracePath.setAttribute('d', traceD);

            ptIndex++;
            self.animationFrameId = requestAnimationFrame(flight);
          } else {
            // Flight completed!
            self.isLaunching = false;
            self.toggleInputs(false);
            
            // Show outcome
            self.showOutcome(result);

            // Record Best Distance
            let currentBest = parseFloat(localStorage.getItem('biolaunch_best_dist') || '0');
            if (result.distance > currentBest) {
              localStorage.setItem('biolaunch_best_dist', result.distance);
              const bestEl = document.getElementById('lab-best-dist-text');
              if (bestEl) bestEl.textContent = result.distance.toFixed(2) + ' m';
            }
          }
        }

        flight();
      }

      // Start the arm swing
      animateSwing();
    },

    showOutcome: function(result) {
      const card = document.getElementById('lab-outcome-card');
      const title = document.getElementById('lab-outcome-title');
      const text = document.getElementById('lab-outcome-text');
      const metrics = document.getElementById('lab-outcome-metrics');

      if (!card || !title || !text || !metrics) return;

      const coach = window.BioPhysics.getCoachingFeedback(result, this.config);
      
      card.className = 'outcome-card'; // reset
      card.classList.add(coach.type === 'danger' ? 'danger-alert' : (coach.type === 'warning' ? 'warning-alert' : 'success-alert'));
      
      title.innerHTML = coach.title;
      text.textContent = coach.text;

      if (result.snapped) {
        metrics.innerHTML = `Launch failed — the arm broke. Stress reached ${Math.round(result.appliedForce)} N.`;
      } else {
        metrics.innerHTML = `Distance: <strong>${result.distance} m</strong> &nbsp;·&nbsp; Launch speed: <strong>${result.launchSpeed} m/s</strong>`;
      }

      card.classList.remove('hidden');
    },

    saveCurrentDesign: function() {
      const teamName = window.BioStorage.getTeamName();
      if (!teamName) {
        alert("Please enter a Team Name on the home screen first!");
        // Route back home
        document.getElementById('nav-home-btn').click();
        return;
      }

      const result = window.BioPhysics.calculateLaunch(this.config);
      if (result.snapped) {
        alert("Cannot save a snapped design! Fix the arm stresses first.");
        return;
      }

      const designRecord = {
        teamName: teamName,
        forearmLength: this.config.forearmLength,
        pivotPosition: this.config.pivotPosition,
        materialId: this.config.materialId,
        actuatorId: this.config.actuatorId,
        actuatorLevel: this.config.actuatorLevel,
        jointId: this.config.jointId,
        baseId: this.config.baseId,
        releaseAngle: this.config.releaseAngle,
        distance: result.distance,
        weight: result.totalWeight
      };

      window.BioStorage.saveDesign(designRecord);
      this.updateSavedDesignsList();
      alert("Design saved successfully! View it in the saved designs panel below.");
    },

    updateSavedDesignsList: function() {
      const container = document.getElementById('lab-saved-list');
      if (!container) return;

      const designs = window.BioStorage.getSavedDesigns();
      if (designs.length === 0) {
        container.innerHTML = `<p class="text-slate-400 text-xs italic text-center py-4">No designs saved yet. Build, launch, and click "Save Design"!</p>`;
        return;
      }

      let html = '';
      designs.forEach(d => {
        const mat = window.BioParts.materials[d.materialId];
        const act = window.BioParts.actuators[d.actuatorId];
        const actSpec = act.types[d.actuatorLevel - 1].name;
        
        html += `
          <div class="saved-card">
            <div>
              <div class="font-bold text-teal-400">Design spec — ${d.timestamp.split(',')[0]}</div>
              <div class="mt-1 text-slate-300 grid grid-cols-2 gap-x-4 gap-y-0.5">
                <span>Material: <strong>${mat.name}</strong></span>
                <span>Length: <strong>${d.forearmLength} cm</strong></span>
                <span>Actuator: <strong>${actSpec}</strong></span>
                <span>Angle: <strong>${d.releaseAngle}°</strong></span>
              </div>
            </div>
            <div class="flex items-center gap-3 self-end md:self-auto">
              <div class="text-right">
                <div class="text-emerald-400 font-black">${d.distance} m</div>
                <div class="text-[10px] text-slate-400">${d.weight} g</div>
              </div>
              <div class="flex gap-1">
                <button class="btn-soft" onclick="BioDesignLab.loadSavedDesign('${d.id}')">Load</button>
                <button class="btn-soft" onclick="BioDesignLab.deleteSavedDesign('${d.id}')">Delete</button>
                <button class="btn-soft" onclick="BioDesignLab.printBlueprint('${d.id}')" title="Print blueprint specification sheet"><svg aria-hidden="true"><use href="#ic-print"/></svg> Print</button>
              </div>
            </div>
          </div>
        `;
      });

      container.innerHTML = html;
    },

    loadSavedDesign: function(designId) {
      const designs = window.BioStorage.getSavedDesigns();
      const d = designs.find(x => x.id === designId);
      if (!d) return;

      document.getElementById('lab-forearm-length').value = d.forearmLength;
      document.getElementById('lab-release-angle').value = d.releaseAngle;
      document.getElementById('lab-material').value = d.materialId;
      document.getElementById('lab-actuator-type').value = d.actuatorId;
      document.getElementById('lab-actuator-level').value = d.actuatorLevel;
      document.getElementById('lab-joint-type').value = d.jointId;
      document.getElementById('lab-base-type').value = d.baseId;
      document.getElementById('lab-pivot-pos').value = d.pivotPosition;

      this.resetLabState();
      this.updateSimulationValues();
      alert("Design specification loaded successfully into parameters!");
    },

    deleteSavedDesign: function(designId) {
      if (confirm("Delete this saved design blueprint?")) {
        window.BioStorage.deleteDesign(designId);
        this.updateSavedDesignsList();
      }
    },

    printBlueprint: function(designId) {
      const designs = window.BioStorage.getSavedDesigns();
      const d = designs.find(x => x.id === designId);
      if (!d) return;

      const mat = window.BioParts.materials[d.materialId];
      const act = window.BioParts.actuators[d.actuatorId];
      const actSpec = act.types[d.actuatorLevel - 1].name;
      const joint = window.BioParts.joints[d.jointId];
      const base = window.BioParts.bases[d.baseId];

      const printWindow = window.open('', '_blank', 'width=800,height=600');
      printWindow.document.write(`
        <html>
        <head>
          <title>BioLaunch Blueprint Specification - ${d.teamName}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; background-color: #ffffff; color: #1e293b; padding: 40px; }
            .border-box { border: 4px double #334155; padding: 30px; }
            h1 { font-family: 'Trebuchet MS', sans-serif; color: #0f172a; margin-top: 0; border-bottom: 2px solid #0f172a; padding-bottom: 10px; text-transform: uppercase; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 30px 0; }
            .spec-card { border: 1px dashed #64748b; padding: 15px; border-radius: 4px; }
            .spec-title { font-weight: bold; color: #0284c7; margin-bottom: 5px; text-transform: uppercase; }
            .metric { font-size: 24px; font-weight: bold; color: #10b981; }
            .footer { margin-top: 50px; font-size: 11px; text-align: center; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 20px; }
            .btn-print { margin-bottom: 20px; font-family: sans-serif; background: #0284c7; color: white; border: none; padding: 10px 20px; font-weight: bold; border-radius: 4px; cursor: pointer; }
            @media print { .btn-print { display: none; } }
          </style>
        </head>
        <body>
          <button class="btn-print" onclick="window.print()">Print Spec Sheet</button>
          <div class="border-box">
            <h1>BioLaunch Bionic Blueprint</h1>
            <h3>Team Profile: ${d.teamName}</h3>
            <p>Generated on: ${d.timestamp}</p>
            
            <div class="grid">
              <div class="spec-card">
                <div class="spec-title">Lever Mechanism</div>
                <div>Forearm segment: <strong>${mat.name}</strong></div>
                <div>Forearm length: <strong>${d.forearmLength} cm</strong></div>
                <div>Pivot placement: <strong>${d.pivotPosition}</strong></div>
              </div>
              <div class="spec-card">
                <div class="spec-title">Muscle / Actuator</div>
                <div>Actuator type: <strong>${act.name}</strong></div>
                <div>Power level: <strong>${actSpec}</strong></div>
                <div>Release angle: <strong>${d.releaseAngle}&deg;</strong></div>
              </div>
              <div class="spec-card">
                <div class="spec-title">Frame &amp; Joint</div>
                <div>Joint connector: <strong>${joint.name}</strong></div>
                <div>Base anchor: <strong>${base.name}</strong></div>
              </div>
              <div class="spec-card">
                <div class="spec-title">Predicted Launch Physics</div>
                <div>Total assembly weight: <strong>${d.weight} grams</strong></div>
                <div>Calculated range: <span class="metric">${d.distance} meters</span></div>
              </div>
            </div>
            
            <p style="margin-top: 30px;"><strong>Notice to Engineers:</strong> This digital design blueprint has been verified as stable and stress-tested. Use the components listed above to construct the physical cardboard, wooden dowel, and PVC launching rig in the studio.</p>
            
            <div class="footer">
              BioLaunch • Year 6 STEM Enrichment Series • Bionic Athletics Initiative
            </div>
          </div>
        </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  // Export to global scope
  window.BioDesignLab = BioDesignLab;

})(window);
