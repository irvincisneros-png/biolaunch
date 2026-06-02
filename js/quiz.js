/**
 * BioLaunch - Quiz and Knowledge Gates
 * Question bank and grading engine to reinforce biological and engineering concepts.
 */
(function(window) {
  'use strict';

  const BioQuiz = {
    // 8 Core educational questions suited for Year 6 gifted students (11-12yo)
    questions: [
      {
        id: 1,
        question: "Which anatomical arm part works like the pivot or hinge of a lever?",
        options: [
          "The humerus bone",
          "The elbow joint",
          "The biceps muscle",
          "The tendon cords"
        ],
        correctAnswer: 1, // index of option (0-indexed)
        explanation: "The elbow joint acts as the fulcrum (pivot point) in the arm's lever system, around which the forearm rotates."
      },
      {
        id: 2,
        question: "Tendons are tough structural bands. What do they connect?",
        options: [
          "Muscle to bone",
          "Bone to bone",
          "Nerve to muscle",
          "Skin to joint"
        ],
        correctAnswer: 0,
        explanation: "Tendons act as the bionic cables connecting skeletal muscles to bones, transmitting the muscle's pulling force to create motion."
      },
      {
        id: 3,
        question: "Ligaments are strong elastic bands. What is their primary job?",
        options: [
          "To connect muscles together",
          "To connect bone to bone and stabilize joints",
          "To trigger chemical muscle contractions",
          "To cushion the tips of bones"
        ],
        correctAnswer: 1,
        explanation: "Ligaments bind bone to bone, acting like structural straps that prevent joints from bending the wrong way or sliding apart."
      },
      {
        id: 4,
        question: "To launch a projectile like a ping-pong ball the absolute farthest, which release angle is best?",
        options: [
          "Around 15 degrees",
          "Around 45 degrees",
          "Around 75 degrees",
          "Around 90 degrees"
        ],
        correctAnswer: 1,
        explanation: "A release angle of 45 degrees perfectly balances vertical height (air time) and horizontal speed, yielding the longest launch."
      },
      {
        id: 5,
        question: "Skeletal muscles can only pull (contract), they cannot actively push. How does the body solve this to move the arm back and forth?",
        options: [
          "Bones pull back automatically like rubber bands",
          "Muscles expand with air to push joints out",
          "Muscles work in opposing pairs (like biceps and triceps)",
          "The spinal cord pushes the joints mechanically"
        ],
        correctAnswer: 2,
        explanation: "To pivot a joint in both directions, muscles work in antagonistic pairs: one muscle pulls to bend the arm (biceps) and another pulls to straighten it (triceps)."
      },
      {
        id: 6,
        question: "How does increasing the length of the forearm lever affect the launch, assuming the muscle has enough force?",
        options: [
          "It makes the ball fly slower because the arm is heavy",
          "It makes the ball fly faster and farther due to high tip speed",
          "It has absolutely no effect on launch distance",
          "It changes the launch angle automatically"
        ],
        correctAnswer: 1,
        explanation: "A longer lever increases the radius of rotation, resulting in a much higher linear speed at the very tip (the launching cup)."
      },
      {
        id: 7,
        question: "Which material is the best choice if you need a forearm that is extremely strong, but you don't mind the extra weight?",
        options: [
          "Cardboard Segment",
          "Thin wooden dowel",
          "PVC Pipe",
          "Paper straw"
        ],
        correctAnswer: 2,
        explanation: "PVC Pipe has thick walls that withstand massive bending stress, but it is heavy and will require a stronger actuator to speed up."
      },
      {
        id: 8,
        question: "Why is keeping a prosthetic limb lightweight so vital for improving a patient's overall quality of life?",
        options: [
          "It prevents the patient from getting too strong",
          "It reduces energy drain and makes the limb comfortable to wear all day",
          "It allows the limb to blend in with their clothing better",
          "It makes the artificial skin look more realistic"
        ],
        correctAnswer: 1,
        explanation: "A lightweight prosthetic requires far less muscle energy to lift and carry, preventing exhaustion and muscle strains in the wearer."
      }
    ],

    askedIndices: [],

    /**
     * Retrieves an unasked question from the bank
     * @returns {Object} Question details
     */
    getRandomQuestion: function() {
      // Reset if all asked
      if (this.askedIndices.length >= this.questions.length) {
        this.askedIndices = [];
      }

      const available = [];
      for (let i = 0; i < this.questions.length; i++) {
        if (!this.askedIndices.includes(i)) {
          available.push(i);
        }
      }

      const randomIdx = available[Math.floor(Math.random() * available.length)];
      this.askedIndices.push(randomIdx);
      return {
        questionIndex: randomIdx,
        data: this.questions[randomIdx]
      };
    },

    /**
     * Grades a student's answer
     * @param {number} questionIdx - Index of question in questions array
     * @param {number} selectedAnswerIdx - Student's chosen option index
     * @returns {Object} Grading results
     */
    checkAnswer: function(questionIdx, selectedAnswerIdx) {
      const q = this.questions[questionIdx];
      const correct = q.correctAnswer === parseInt(selectedAnswerIdx);

      return {
        correct: correct,
        correctOptionText: q.options[q.correctAnswer],
        explanation: q.explanation
      };
    }
  };

  // Export to global scope
  window.BioQuiz = BioQuiz;

})(window);
