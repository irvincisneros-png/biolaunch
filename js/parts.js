/**
 * BioLaunch - Parts and Materials Catalog
 * Defines the components, costs, weights, strengths, and metadata for custom arm designs.
 */
(function(window) {
  'use strict';

  const BioParts = {
    // Forearm Materials
    materials: {
      cardboard: {
        id: 'cardboard',
        name: 'Cardboard Segment',
        emoji: '📦',
        cost: 5,               // cheap
        density: 0.4,          // grams per cm (light weight)
        maxForce: 38.0,        // very weak (easy to snap)
        color: '#d7a15c',      // cardboard tan
        description: 'Super lightweight and cheap, but extremely weak. Snaps easily under high tension.'
      },
      dowel: {
        id: 'dowel',
        name: 'Wooden Dowel',
        emoji: '🪵',
        cost: 15,              // medium
        density: 1.0,          // grams per cm (medium weight)
        maxForce: 85.0,        // medium strength
        color: '#e5c292',      // natural wood
        description: 'Great mid-range option. Moderate weight and strength. Handles normal launches well.'
      },
      pvc: {
        id: 'pvc',
        name: 'PVC Pipe',
        emoji: '🧪',
        cost: 30,              // expensive
        density: 2.2,          // grams per cm (heavy weight)
        maxForce: 180.0,       // very strong (hardly ever snaps)
        color: '#eef1f6',      // clean off-white
        description: 'Extremely strong and rigid. Can handle maximum bionic forces, but the high weight slows down tip velocity.'
      }
    },

    // Actuators (muscles/tendons analog)
    actuators: {
      elastic: {
        id: 'elastic',
        name: 'Elastic Tension Bands',
        emoji: '🥨',
        description: 'Stores potential energy by stretching rubber bands. Provides fast, snap-back action.',
        types: [
          { level: 1, name: 'Light Band (x1)', cost: 5, power: 22, forceApplied: 22, color: '#ffb3ba' },
          { level: 2, name: 'Medium Bands (x2)', cost: 10, power: 45, forceApplied: 45, color: '#ffdfba' },
          { level: 3, name: 'Strong Bands (x3)', cost: 15, power: 68, forceApplied: 68, color: '#ffffba' },
          { level: 4, name: 'Heavy Bands (x4)', cost: 20, power: 90, forceApplied: 90, color: '#baffc9' },
          { level: 5, name: 'Extreme Bands (x5)', cost: 25, power: 110, forceApplied: 110, color: '#bae1ff' }
        ]
      },
      counterweight: {
        id: 'counterweight',
        name: 'Mechanical Counterweight',
        emoji: '⚖️',
        description: 'Uses gravity pulling down a heavy mass to rotate the arm. Solid and steady momentum.',
        types: [
          { level: 1, name: '100g Weight', cost: 5, power: 20, forceApplied: 25, color: '#e2e2e2' },
          { level: 2, name: '200g Weight', cost: 10, power: 42, forceApplied: 50, color: '#c0c0c0' },
          { level: 3, name: '300g Weight', cost: 15, power: 65, forceApplied: 75, color: '#a0a0a0' },
          { level: 4, name: '400g Weight', cost: 20, power: 85, forceApplied: 95, color: '#808080' },
          { level: 5, name: '500g Weight', cost: 25, power: 105, forceApplied: 115, color: '#606060' }
        ]
      }
    },

    // Joints / Pivots
    joints: {
      standard: {
        id: 'standard',
        name: 'Standard Pin Joint',
        emoji: '📌',
        cost: 5,
        frictionFactor: 1.0,  // standard friction
        description: 'A basic plastic friction hinge. Standard efficiency.'
      },
      bearing: {
        id: 'bearing',
        name: 'Ball-Bearing Joint',
        emoji: '⚙️',
        cost: 15,
        frictionFactor: 0.7,  // lower friction = higher launch efficiency
        description: 'Smooth, double-bearing steel axle. Dramatically reduces friction, letting the arm pivot faster.'
      }
    },

    // Base Mounts
    bases: {
      clamp: {
        id: 'clamp',
        name: 'Table-Edge Clamp',
        emoji: '🗜️',
        cost: 5,
        weight: 120, // grams
        description: 'Basic plastic mounting clamp. Sturdy enough for normal loads.'
      },
      heavy: {
        id: 'heavy',
        name: 'Steel Anchor Plate',
        emoji: '⚓',
        cost: 15,
        weight: 350, // grams (extra heavy, increases structural balance)
        description: 'A solid steel plate that keeps the entire rig completely stationary during launch.'
      }
    },

    // Ball Constants
    ball: {
      name: 'Ping-Pong Ball',
      emoji: '⚪',
      mass: 2.7, // grams (official ping pong weight)
      radius: 2.0 // cm
    }
  };

  // Export to global scope
  window.BioParts = BioParts;

})(window);
