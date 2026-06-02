/**
 * BioLaunch - Physics Engine
 * Handles all deterministic calculations for arm mass, joint stress, bending force,
 * projectile trajectory, and material structural failure.
 */
(function(window) {
  'use strict';

  const BioPhysics = {
    // Environmental Constants (Adjustable by teachers)
    CONSTANTS: {
      G: 9.81,                // Gravity (m/s^2)
      LAUNCH_HEIGHT: 1.0,     // Initial height of the ping-pong cup off the ground (meters)
      BALL_MASS: 2.7,         // Mass of the ping pong ball (grams)
      NOMINAL_LENGTH: 30.0,   // Reference length for calculations (cm)
      EFFICIENCY_SCALE: 0.09, // Scaling factor to produce realistic classroom ranges (2m - 16m)
      STRESS_FACTOR: 0.6      // Bending-moment calibration. Tuned so the DEFAULT design
                              // (Wooden Dowel, 30 cm, power 3) is stable (~72% load),
                              // while high power or long levers still snap weak materials.

    },

    /**
     * Calculates the physical properties and launch parameters for a given configuration
     * @param {Object} config - Active selection properties
     * @returns {Object} Physical properties & launch analytics
     */
    calculateLaunch: function(config) {
      const forearmLen = parseFloat(config.forearmLength); // cm (typically 15 to 50)
      const material = window.BioParts.materials[config.materialId];
      const actuatorType = window.BioParts.actuators[config.actuatorId];
      const actuatorLevel = parseInt(config.actuatorLevel); // 1 to 5
      const actuator = actuatorType.types[actuatorLevel - 1];
      const joint = window.BioParts.joints[config.jointId];
      const base = window.BioParts.bases[config.baseId];
      const angleDeg = parseFloat(config.releaseAngle); // degrees (0 to 90)

      // 1. Calculate weights of all components (in grams)
      const forearmMass = forearmLen * material.density;
      const actuatorMass = actuatorLevel * 22.0; // more powerful elastic bands/weights are heavier
      const jointMass = joint.id === 'bearing' ? 80.0 : 30.0;
      const baseMass = base.id === 'heavy' ? 350.0 : 120.0;
      
      const totalWeight = Math.round(forearmMass + actuatorMass + jointMass + baseMass + this.CONSTANTS.BALL_MASS);

      // 2. Structural stress limits (Bending moment)
      // Stress increases with forearm length (leverage) and actuator power
      const pivotOffset = config.pivotPosition === 'long' ? 1.2 : (config.pivotPosition === 'short' ? 0.8 : 1.0);
      const appliedForce = actuator.forceApplied * (1.0 + (forearmLen / this.CONSTANTS.NOMINAL_LENGTH) * 0.5) * pivotOffset * this.CONSTANTS.STRESS_FACTOR;
      
      const snapped = appliedForce > material.maxForce;
      let failureReason = '';

      if (snapped) {
        failureReason = `Your ${material.name} forearm experienced a bending force of ${Math.round(appliedForce)} N, which exceeded its limit of ${Math.round(material.maxForce)} N!`;
      }

      // 3. Stored Energy (Joules analog)
      // E scales with actuator power and joint efficiency
      const baseEnergy = actuator.power * 820.0; 
      
      // 4. Effective Mass (Rod inertia + point mass)
      // I = 1/3 * m_forearm * L^2 + m_ball * L^2
      // Effective rotational mass is proportional to this inertia
      const effectiveMass = (forearmMass * 0.33) + this.CONSTANTS.BALL_MASS;

      // 5. Initial Velocity (v = sqrt(2 * E / M_eff) * (L / NominalL) * efficiency)
      const angleRad = (angleDeg * Math.PI) / 180.0;
      const leverageFactor = (forearmLen / this.CONSTANTS.NOMINAL_LENGTH) * pivotOffset;
      
      // Calculate velocity if not snapped
      let v = 0;
      if (!snapped) {
        const kineticRatio = (2 * baseEnergy) / effectiveMass;
        v = Math.sqrt(kineticRatio) * leverageFactor * joint.frictionFactor * this.CONSTANTS.EFFICIENCY_SCALE;
      }

      // 6. Projectile Trajectory (2D kinematics)
      const v_x = v * Math.cos(angleRad);
      const v_y = v * Math.sin(angleRad);
      
      // Solving quadratic equation for flight time: y_0 + v_y * t - 0.5 * g * t^2 = 0
      const g = this.CONSTANTS.G;
      const y0 = this.CONSTANTS.LAUNCH_HEIGHT;
      
      let flightTime = 0;
      let range = 0;
      
      if (v > 0) {
        const discriminant = (v_y * v_y) + (2 * g * y0);
        if (discriminant >= 0) {
          flightTime = (v_y + Math.sqrt(discriminant)) / g;
          range = v_x * flightTime;
        }
      }

      // Generate flight coordinates for trajectory plotting
      const points = [];
      const numPoints = 40;
      if (!snapped && flightTime > 0) {
        for (let i = 0; i <= numPoints; i++) {
          const t = (flightTime * i) / numPoints;
          const x = v_x * t;
          const y = y0 + (v_y * t) - (0.5 * g * t * t);
          points.push({ x: x, y: Math.max(0, y) });
        }
      }

      return {
        forearmMass: parseFloat(forearmMass.toFixed(1)),
        totalWeight: totalWeight,
        appliedForce: parseFloat(appliedForce.toFixed(1)),
        snapped: snapped,
        failureReason: failureReason,
        launchSpeed: parseFloat(v.toFixed(2)),
        flightTime: parseFloat(flightTime.toFixed(2)),
        distance: parseFloat(range.toFixed(2)),
        trajectory: points,
        maxForceLimit: material.maxForce
      };
    },

    /**
     * Generates a structural recommendation message based on launch parameters
     */
    getCoachingFeedback: function(result, config) {
      if (result.snapped) {
        const material = window.BioParts.materials[config.materialId];
        return {
          title: `<svg aria-hidden="true"><use href="#ic-alert"/></svg> Structural failure!`,
          text: `Your ${material.name} snapped because the actuator force was too strong for the lever length. Try a stronger material like ${material.id === 'cardboard' ? 'Wooden Dowel' : 'PVC Pipe'}, lower the actuator power, or shorten the forearm.`,
          type: "danger"
        };
      }

      const angle = parseFloat(config.releaseAngle);
      if (angle > 65) {
        return {
          title: `<svg aria-hidden="true"><use href="#ic-alert"/></svg> Launch angle too high`,
          text: `A release angle of ${angle}° sends the ball almost straight up instead of forward. Try lowering it closer to 45° to balance height and distance.`,
          type: "warning"
        };
      }
      
      if (angle < 25) {
        return {
          title: `<svg aria-hidden="true"><use href="#ic-alert"/></svg> Launch angle too low`,
          text: `A release angle of ${angle}° drives the ball into the ground quickly. Try raising it closer to 45° to give the ball more time in the air.`,
          type: "warning"
        };
      }

      const material = window.BioParts.materials[config.materialId];
      if (material.id === 'pvc' && result.distance < 6.0) {
        return {
          title: `<svg aria-hidden="true"><use href="#ic-alert"/></svg> Heavy material is slowing you down`,
          text: "PVC Pipe is very strong, but its weight adds inertia and slows the arm. If you don't need that strength, try a lighter Wooden Dowel or Cardboard.",
          type: "warning"
        };
      }

      if (result.distance > 10.0) {
        return {
          title: `<svg aria-hidden="true"><use href="#ic-rocket"/></svg> Incredible engineering!`,
          text: `Fantastic — your arm reached ${result.distance} m! Leverage, material strength and actuator power are beautifully balanced.`,
          type: "success"
        };
      }

      return {
        title: `<svg aria-hidden="true"><use href="#ic-check"/></svg> Stable design`,
        text: `Solid launch — you reached ${result.distance} m. Can you push it further by tweaking forearm length or lowering joint friction?`,
        type: "success"
      };
    }
  };

  // Export to global scope
  window.BioPhysics = BioPhysics;

})(window);
