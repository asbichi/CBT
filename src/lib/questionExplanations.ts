import { Question } from '../types';

/**
 * Step-by-step worked solutions and concise explanations for JAMB UTME questions,
 * especially Mathematics, Physics, Chemistry, Accounts, Economics, and Geography calculations.
 */
export const QUESTION_EXPLANATIONS: Record<string, string> = {
  // ==========================================
  // MATHEMATICS (jamb_math_1 .. jamb_math_50)
  // ==========================================
  jamb_math_1:
    'Rewrite 0.000144 in standard form: 1.44 × 10⁻⁴. Taking the square root (power 1/2): √(1.44 × 10⁻⁴) = √1.44 × 10^(−4/2) = 1.2 × 10⁻².',
  jamb_math_2:
    '27^(2/3) = (³√27)² = 3² = 9. 16^(−3/4) = 1 / (⁴√16)³ = 1 / 2³ = 1/8. Multiply them: 9 × 1/8 = 9/8.',
  jamb_math_3:
    'Factor 18 = 2 × 3². Therefore log₁₀(18) = log₁₀(2) + 2·log₁₀(3) = 0.3010 + 2(0.4771) = 0.3010 + 0.9542 = 1.2552.',
  jamb_math_4:
    'Convert from logarithmic to exponential form: x − 3 = 2⁴ = 16. Therefore x = 16 + 3 = 19.',
  jamb_math_5:
    'Multiply numerator and denominator by the conjugate (√5 + √2): 6(√5 + √2) / ((√5)² − (√2)²) = 6(√5 + √2) / (5 − 2) = 6(√5 + √2) / 3 = 2(√5 + √2).',
  jamb_math_6:
    'Simplify each surd: √75 = √(25×3) = 5√3, √48 = √(16×3) = 4√3, √12 = √(4×3) = 2√3. Combine: 5√3 + 4√3 − 2√3 = 7√3.',
  jamb_math_7:
    'Expand in powers of 2: 1×2⁴ + 1×2³ + 0×2² + 1×2¹ + 1×2⁰ = 16 + 8 + 0 + 2 + 1 = 27.',
  jamb_math_8:
    'Use Sₙ = (n/2)[2a + (n − 1)d] with a = 3, d = 7 − 3 = 4, n = 10: S₁₀ = (10/2)[2(3) + 9(4)] = 5[6 + 36] = 5 × 42 = 210.',
  jamb_math_9:
    'For a GP, T₄ = a·r³. Substituting T₄ = 54 and a = 2: 2r³ = 54 ⇒ r³ = 27 ⇒ r = ³√27 = 3.',
  jamb_math_10:
    'First term a = 1, common ratio r = 1/3. Since |r| < 1, S∞ = a / (1 − r) = 1 / (1 − 1/3) = 1 / (2/3) = 3/2.',
  jamb_math_11:
    'By inclusion-exclusion: n(M ∪ P) = n(M) + n(P) − n(M ∩ P) = 25 + 20 − 10 = 35. Neither = 40 − 35 = 5 students.',
  jamb_math_12:
    'Find two numbers whose product is 6 × (−3) = −18 and sum is −7: −9 and +2. Split middle term: 6x² − 9x + 2x − 3 = 3x(2x − 3) + 1(2x − 3) = (2x − 3)(3x + 1).',
  jamb_math_13:
    'Add both equations: (2x + y) + (x − y) = 7 + 2 ⇒ 3x = 9 ⇒ x = 3. Substitute into x − y = 2: 3 − y = 2 ⇒ y = 1.',
  jamb_math_14:
    'For x² − 5x + 6 = 0: sum of roots α + β = 5, product αβ = 6. Use α² + β² = (α + β)² − 2αβ = 5² − 2(6) = 25 − 12 = 13.',
  jamb_math_15:
    'Subtract 3x from both sides: −5 < 2x + 3. Subtract 3: −8 < 2x. Divide by 2: −4 < x, i.e., x > −4.',
  jamb_math_16:
    'From v = u + at, subtract u from both sides: v − u = at. Divide both sides by a: t = (v − u)/a.',
  jamb_math_17:
    'Direct variation: y = kx². Substitute y = 36, x = 3: 36 = 9k ⇒ k = 4. When x = 5: y = 4 × 5² = 4 × 25 = 100.',
  jamb_math_18:
    'By the Remainder Theorem, substitute x = 2 into f(x): f(2) = 2³ − 2(2²) + 4(2) − 5 = 8 − 8 + 8 − 5 = 3.',
  jamb_math_19:
    'Total ratio parts = 2 + 3 + 5 = 10. Bola’s share = (3/10) × ₦12,000 = ₦3,600.',
  jamb_math_20:
    'Profit = ₦5,000 − ₦4,000 = ₦1,000. Percentage profit = (Profit / Cost Price) × 100% = (1,000 / 4,000) × 100% = 25%.',
  jamb_math_21:
    'Use I = (P × R × T) / 100 = (25,000 × 6 × 4) / 100 = 250 × 24 = ₦6,000.',
  jamb_math_22:
    'Gradient m = (y₂ − y₁) / (x₂ − x₁) = (11 − 3) / (6 − 2) = 8 / 4 = 2.',
  jamb_math_23:
    'Distance d = √[(x₂ − x₁)² + (y₂ − y₁)²] = √[(3 − (−1))² + (5 − 2)²] = √(4² + 3²) = √(16 + 9) = √25 = 5.',
  jamb_math_24:
    'Use y − y₁ = m(x − x₁): y − 4 = 3(x − 1) ⇒ y = 3x − 3 + 4 ⇒ y = 3x + 1.',
  jamb_math_25:
    'A hexagon has n = 6 sides. Sum of interior angles = (n − 2) × 180° = (6 − 2) × 180° = 4 × 180° = 720°.',
  jamb_math_26:
    'Sum of exterior angles of any polygon is 360°. Number of sides n = 360° / 40° = 9.',
  jamb_math_27:
    'By Pythagoras’ theorem: c² = a² + b² = 5² + 12² = 25 + 144 = 169. Hypotenuse c = √169 = 13 cm.',
  jamb_math_28:
    'Using sin²θ + cos²θ = 1: cos²θ = 1 − (3/5)² = 1 − 9/25 = 16/25. Since θ is acute, cos θ = √(16/25) = 4/5.',
  jamb_math_29:
    'Substitute exact values: tan 45° = 1, cos 60° = 1/2, sin 30° = 1/2. Therefore 1 + 1/2 − 1/2 = 1.',
  jamb_math_30:
    'Arc length = (θ / 360°) × 2πr = (120 / 360) × 2 × (22/7) × 7 = (1/3) × 44 = 14.67 cm.',
  jamb_math_31:
    'Radius r = diameter / 2 = 14 / 2 = 7 cm. Area = πr² = (22/7) × 7 × 7 = 22 × 7 = 154 cm².',
  jamb_math_32:
    'Volume of cylinder V = πr²h = (22/7) × 7² × 10 = 22 × 7 × 10 = 1,540 cm³.',
  jamb_math_33:
    'Slant height l = √(r² + h²) = √(3² + 4²) = √(9 + 16) = √25 = 5 cm.',
  jamb_math_34:
    'Determinant = (x)(4) − (2)(3) = 4x − 6. Set equal to 10: 4x − 6 = 10 ⇒ 4x = 16 ⇒ x = 4.',
  jamb_math_35:
    'For [[a, b], [c, d]], det = (2)(2) − (1)(3) = 4 − 3 = 1. Inverse = (1/det) × [[d, −b], [−c, a]] = [[2, −1], [−3, 2]].',
  jamb_math_36:
    'Apply the power rule d/dx(xⁿ) = n·xⁿ⁻¹ term by term: d/dx(4x³ − 3x² + 5x − 7) = 12x² − 6x + 5.',
  jamb_math_37:
    'Differentiate: dy/dx = 2x − 4. Set to 0 for turning point: 2x − 4 = 0 ⇒ x = 2. Minimum value y = (2)² − 4(2) + 7 = 4 − 8 + 7 = 3.',
  jamb_math_38:
    'Integrate: ∫(3x² + 2x)dx = x³ + x². Evaluate from 0 to 2: (2³ + 2²) − (0³ + 0²) = (8 + 4) − 0 = 12.',
  jamb_math_39:
    'Apply ∫xⁿ dx = xⁿ⁺¹/(n+1) + C: ∫(6x + 4)dx = 6(x²/2) + 4x + C = 3x² + 4x + C.',
  jamb_math_40:
    'Mean = (4 + 7 + 9 + 10 + 15) / 5 = 45 / 5 = 9.',
  jamb_math_41:
    'Sort in ascending order: 5, 7, 8, 10, 12, 15, 19. The middle (4th) value is 10.',
  jamb_math_42:
    'The mode is the most frequent value. 5 appears three times (3 appears twice; 7, 8, 9 appear once), so mode = 5.',
  jamb_math_43:
    'Mean x̄ = (2 + 4 + 6)/3 = 4. Squared deviations: (2−4)² = 4, (4−4)² = 0, (6−4)² = 4. Variance = (4 + 0 + 4)/3 = 8/3.',
  jamb_math_44:
    'Prime numbers on a standard die are {2, 3, 5} (3 outcomes out of 6). Probability = 3/6 = 1/2.',
  jamb_math_45:
    'Total balls = 4 + 6 = 10. P(red) = 4/10 = 2/5.',
  jamb_math_46:
    '"MATH" has 4 distinct letters. Number of arrangements = 4! = 4 × 3 × 2 × 1 = 24.',
  jamb_math_47:
    'Use ⁿCᵣ = n! / [r!(n − r)!]: ⁵C₂ = 5! / (2! × 3!) = (5 × 4) / (2 × 1) = 10.',
  jamb_math_48:
    'Magnitude |a| = √(x² + y²) = √(3² + 4²) = √(9 + 16) = √25 = 5.',
  jamb_math_49:
    'Convert to base 10: 101₂ = 5, 11₂ = 3. Product = 5 × 3 = 15. Convert 15 to binary: 8 + 4 + 2 + 1 = 1111₂.',
  jamb_math_50:
    'tan 45° = height / distance ⇒ 1 = h / 20 ⇒ h = 20 × 1 = 20 m.',

  // ==========================================
  // PHYSICS (jamb_phy_1 .. jamb_phy_50)
  // ==========================================
  jamb_phy_1: 'Speed has magnitude only (scalar) and is derived from distance/time; velocity, acceleration, and displacement are vectors.',
  jamb_phy_2: 'Impulse = Force × Time (F·t), so its SI unit is Newton-second (Ns).',
  jamb_phy_3: 'Vernier callipers have internal jaws specifically designed to measure internal diameters of hollow objects like test tubes.',
  jamb_phy_4: 'Use s = ut + ½at² with u = 0, a = 3 m/s², t = 4 s: s = 0 + ½(3)(4²) = ½ × 3 × 16 = 24 m.',
  jamb_phy_5: 'At maximum height, v = 0. Use v² = u² − 2gH: 0 = 20² − 2(10)H ⇒ 20H = 400 ⇒ H = 20 m.',
  jamb_phy_6: 'The area under a velocity-time (v-t) graph equals distance/displacement covered; its slope equals acceleration.',
  jamb_phy_7: 'Kinetic energy KE = ½mv² = ½ × 5 × 6² = ½ × 5 × 36 = 90 J.',
  jamb_phy_8: 'Work done W = F × d = 400 × 5 = 2,000 J. Power P = W / t = 2,000 / 10 = 200 W.',
  jamb_phy_9: 'Newton’s second law states F = Δp / Δt, i.e., rate of change of momentum is proportional to applied force.',
  jamb_phy_10: 'Change in momentum = Impulse = F × t = 20 N × 3 s = 60 Ns.',
  jamb_phy_11: 'Efficiency = (MA / VR) × 100% = (4 / 5) × 100% = 80%.',
  jamb_phy_12: 'Hydrostatic pressure P = ρgh = 1000 × 10 × 5 = 50,000 Pa.',
  jamb_phy_13: 'Archimedes’ principle states that upthrust equals the weight of fluid displaced by the immersed body.',
  jamb_phy_14: 'Molecules at a liquid surface experience unbalanced inward cohesive forces from neighbouring molecules, creating surface tension.',
  jamb_phy_15: 'Hooke’s law: F = ke, meaning extension e is directly proportional to applied force F within the elastic limit.',
  jamb_phy_16: 'A thermocouple has a very small thermal capacity, allowing it to respond almost instantly to rapidly changing temperatures.',
  jamb_phy_17: 'Convert Celsius to Kelvin: T(K) = T(°C) + 273 = 27 + 273 = 300 K.',
  jamb_phy_18: 'Use Q = mcΔθ = 2 × 4200 × (30 − 20) = 2 × 4200 × 10 = 84,000 J.',
  jamb_phy_19: 'Latent heat is absorbed or released during a phase change at constant temperature (breaking/forming intermolecular bonds).',
  jamb_phy_20: 'Unlike conduction and convection, radiation does not require a material medium and travels through a vacuum.',
  jamb_phy_21: 'Boyle’s law states P₁V₁ = P₂V₂ (pressure is inversely proportional to volume) for a fixed mass of gas at constant temperature.',
  jamb_phy_22: 'Only transverse waves can be polarized; longitudinal waves (like sound) cannot.',
  jamb_phy_23: 'Wave speed v = fλ = 50 Hz × 4 m = 200 m/s.',
  jamb_phy_24: 'An echo travels to the wall and back (distance 2d). So d = (v × t) / 2 = (340 × 4) / 2 = 680 m.',
  jamb_phy_25: 'Higher frequency produces a higher pitch; amplitude controls loudness.',
  jamb_phy_26: 'A convex mirror always forms a virtual, erect, diminished image, giving drivers a wider field of view.',
  jamb_phy_27: 'Use lens formula 1/f = 1/u + 1/v: 1/10 = 1/20 + 1/v ⇒ 1/v = 1/10 − 1/20 = 1/20 ⇒ v = 20 cm on the opposite side.',
  jamb_phy_28: 'A myopic eye focuses distant images in front of the retina; a diverging (concave) lens spreads rays so they focus on the retina.',
  jamb_phy_29: 'Violet light has the shortest wavelength and highest refractive index in glass, so it deviates the most.',
  jamb_phy_30: 'Use n = c / v ⇒ v = c / n = (3.0 × 10⁸) / 1.5 = 2.0 × 10⁸ m/s.',
  jamb_phy_31: 'Pendulum period T = 2π√(l / g) = 2π√(1.0 / π²) = 2π × (1/π) = 2.0 s.',
  jamb_phy_32: 'Both charges are positive (like charges), so the electrostatic force between them is repulsive.',
  jamb_phy_33: 'For capacitors in series: 1/C = 1/6 + 1/6 = 2/6 = 1/3 ⇒ C = 3 μF.',
  jamb_phy_34: 'Electrical energy E = I²Rt = (2²) × 10 × 5 = 4 × 10 × 5 = 200 J.',
  jamb_phy_35: 'Parallel resistors: 1/R = 1/2 + 1/3 + 1/6 = (3 + 2 + 1)/6 = 6/6 = 1 ⇒ R = 1 Ω.',
  jamb_phy_36: 'Convert power to kW: 2000 W = 2 kW. Energy = Power × Time = 2 kW × 3 h = 6 kWh.',
  jamb_phy_37: 'A dynamo/generator converts mechanical energy into electrical energy using electromagnetic induction.',
  jamb_phy_38: 'Transformer equation: Vₛ / Vₚ = Nₛ / Nₚ ⇒ Vₛ = 220 × (100 / 500) = 220 × 0.2 = 44 V.',
  jamb_phy_39: 'Lenz’s law ensures induced current opposes the change producing it, conserving energy.',
  jamb_phy_40: 'In a purely capacitive AC circuit, current leads the applied voltage by 90° (π/2 radians).',
  jamb_phy_41: 'The neutron has approximately the same mass as a proton (~1 u) and carries zero electrical charge.',
  jamb_phy_42: 'Number of half-lives n = 15 / 5 = 3. Fraction remaining = (1/2)³ = 1/8.',
  jamb_phy_43: 'Gamma rays are high-energy electromagnetic waves with no mass or charge, giving them the greatest penetrating power.',
  jamb_phy_44: 'An alpha particle is ⁴₂He (2 protons + 2 neutrons), so emitting it lowers the atomic number by 2 and mass number by 4.',
  jamb_phy_45: 'The photoelectric effect is the ejection of electrons from a metal surface when illuminated by light above its threshold frequency.',
  jamb_phy_46: 'Doping a semiconductor with trivalent atoms (e.g., boron) creates a p-type semiconductor whose majority carriers are positive holes.',
  jamb_phy_47: 'Work function (Φ = hf₀) is the minimum energy required to liberate an electron from a metal surface.',
  jamb_phy_48: 'Escape velocity v = √(2gR) = √(2 × 10 × 6.4 × 10⁶) = √(1.28 × 10⁸) ≈ 11,314 m/s ≈ 11.3 km/s.',
  jamb_phy_49: 'In uniform circular motion, speed stays constant while direction continuously changes (so velocity, acceleration, and momentum change).',
  jamb_phy_50: 'X-rays are produced when high-speed electrons are rapidly decelerated upon hitting a high-melting-point heavy metal target (e.g., tungsten).',

  // ==========================================
  // CHEMISTRY (jamb_chem_1 .. jamb_chem_50)
  // ==========================================
  jamb_chem_1: 'Simple distillation boils the water into vapour and condenses it back, leaving dissolved salts behind.',
  jamb_chem_2: 'Mass number A = Protons + Neutrons = 11 + 12 = 23.',
  jamb_chem_3: 'Isotopes are atoms of the same element with the same atomic number (protons) but different numbers of neutrons.',
  jamb_chem_4: 'Maximum electrons in shell n = 2n². For M-shell (n = 3): 2 × 3² = 2 × 9 = 18 electrons.',
  jamb_chem_5: 'Electrovalent (ionic) bonding forms via complete transfer of electrons from a metal atom to a non-metal atom.',
  jamb_chem_6: 'Strong intermolecular hydrogen bonding in H₂O requires much more heat energy to overcome than weak dipole forces in H₂S.',
  jamb_chem_7: 'Divide % by atomic mass: C = 40/12 = 3.33, H = 6.7/1 = 6.7, O = 53.3/16 = 3.33. Divide by smallest (3.33): C:H:O = 1:2:1 ⇒ CH₂O.',
  jamb_chem_8: 'Molar mass of CO₂ = 12 + 2(16) = 44 g/mol. Moles n = mass / molar mass = 11 / 44 = 0.25 mol.',
  jamb_chem_9: 'At STP, 1 mole of any ideal gas occupies 22.4 dm³. Volume of 2 moles = 2 × 22.4 = 44.8 dm³.',
  jamb_chem_10: 'By Graham’s law, diffusion rate ∝ 1/√M. H₂ has the lowest molar mass (2 g/mol), so it diffuses fastest.',
  jamb_chem_11: 'On the pH scale (0–14), values below 3 indicate strong acidity; 7 is neutral; above 7 is alkaline.',
  jamb_chem_12: 'Phenolphthalein is colourless in acidic/neutral media and turns pink in alkaline solutions.',
  jamb_chem_13: 'An acid salt (e.g., NaHSO₄, NaHCO₃) retains one or more replaceable hydrogen ions.',
  jamb_chem_14: 'In KMnO₄: K = +1, O = −2. Set sum to 0: (+1) + Mn + 4(−2) = 0 ⇒ Mn − 7 = 0 ⇒ Mn = +7.',
  jamb_chem_15: 'H₂ removes oxygen from CuO and gets oxidized to H₂O, so hydrogen acts as the reducing agent.',
  jamb_chem_16: 'Molten NaCl contains only Na⁺ and Cl⁻ ions. At the negative cathode, Na⁺ gains electrons to form sodium metal.',
  jamb_chem_17: 'Faraday’s first law: m ∝ Q (where Q = It is the quantity of electricity in coulombs).',
  jamb_chem_18: 'Lower temperature lowers average kinetic energy and collision frequency, decreasing the reaction rate.',
  jamb_chem_19: 'Exothermic reactions release heat to the surroundings, so ΔH = H(products) − H(reactants) < 0 (negative).',
  jamb_chem_20: 'Left side has 1 + 3 = 4 moles of gas; right side has 2 moles. Higher pressure shifts equilibrium toward fewer gas moles (right, NH₃).',
  jamb_chem_21: 'Group VII elements (F, Cl, Br, I, At) are called halogens ("salt formers").',
  jamb_chem_22: 'Nuclear charge increases and atomic radius decreases left-to-right across a period, increasing attraction for bonding electrons.',
  jamb_chem_23: 'CO₂ reacts with Ca(OH)₂ (lime water) to form an insoluble white precipitate of CaCO₃, turning it milky.',
  jamb_chem_24: 'Oxygen supports combustion and readily relights a glowing wooden splint.',
  jamb_chem_25: 'The brown ring test (FeSO₄ + conc. H₂SO₄) is the confirmatory test for nitrate (NO₃⁻) ions.',
  jamb_chem_26: 'Permanent hardness is caused by dissolved CaSO₄ and MgSO₄ (not removed by boiling).',
  jamb_chem_27: 'The Haber process combines N₂ and H₂ over an iron catalyst at high pressure to produce NH₃.',
  jamb_chem_28: 'In the Contact process for H₂SO₄ manufacture, vanadium(V) oxide (V₂O₅) catalyzes 2SO₂ + O₂ ⇌ 2SO₃.',
  jamb_chem_29: 'Bauxite (Al₂O₃·2H₂O) is the primary ore from which aluminium is extracted by electrolysis.',
  jamb_chem_30: 'Brass is an alloy of copper (Cu) and zinc (Zn). (Bronze is copper and tin.)',
  jamb_chem_31: 'Sodium is a very reactive Group I alkali metal that reacts vigorously with cold water to form NaOH and H₂.',
  jamb_chem_32: 'Saturated hydrocarbons (alkanes) follow CₙH₂ₙ₊₂; alkenes follow CₙH₂ₙ; alkynes follow CₙH₂ₙ₋₂.',
  jamb_chem_33: 'Ethene (an unsaturated alkene) undergoes addition reaction with Br₂, rapidly decolourizing brown bromine water.',
  jamb_chem_34: 'The carboxyl functional group −COOH characterizes alkanoic (carboxylic) acids.',
  jamb_chem_35: 'The 3-carbon chain is "prop-", and the −OH group is on carbon 1, giving propan-1-ol.',
  jamb_chem_36: 'Esterification: alkanol + alkanoic acid ⇌ ester + water (catalyzed by concentrated H₂SO₄).',
  jamb_chem_37: 'Boiling fats/oils with alkali (NaOH/KOH) to form soap and glycerol is called saponification.',
  jamb_chem_38: 'Cracking breaks large, heavy hydrocarbon molecules into smaller, high-demand petrol fractions and alkenes.',
  jamb_chem_39: 'Carboxylic acids react with carbonates (Na₂CO₃) to liberate CO₂ gas with effervescence.',
  jamb_chem_40: 'Isomers share the same molecular formula but differ in structural or spatial arrangement.',
  jamb_chem_41: 'Graphite has delocalized π-electrons moving freely between its carbon layers, enabling electrical conductivity.',
  jamb_chem_42: 'Polythene (polyethylene) is produced by addition polymerization of ethene (CH₂=CH₂) monomers.',
  jamb_chem_43: 'H₂SO₄ is called the "king of chemicals" because it is used across fertilizers, batteries, detergents, and industry.',
  jamb_chem_44: 'Mole ratio NaOH : HCl = 1 : 1. Using CₐVₐ = C_bV_b: Cₐ × 20 = 0.1 × 25 ⇒ Cₐ = 2.5 / 20 = 0.125 M.',
  jamb_chem_45: 'Carbon(IV) oxide (CO₂) traps infrared radiation in the atmosphere, driving global warming.',
  jamb_chem_46: 'Adding NaOH(aq) to Cu²⁺ ions precipitates light-blue copper(II) hydroxide, Cu(OH)₂.',
  jamb_chem_47: 'The azimuthal quantum number l (0=s, 1=p, 2=d, 3=f) specifies the shape of an atomic orbital.',
  jamb_chem_48: 'Each carbon in ethyne (H−C≡C−H) has 2 regions of electron density (linear, 180°), giving sp hybridization.',
  jamb_chem_49: 'Al₂O₃ reacts with both acids and alkalis, making it an amphoteric oxide.',
  jamb_chem_50: 'Complete combustion equation: CH₄ + 2O₂ → CO₂ + 2H₂O.',

  // ==========================================
  // OTHER CALCULATION QUESTIONS (Accounts, Economics, Geography, Biology)
  // ==========================================
  jamb_econ_4: 'Since |PED| = 0.4 < 1, percentage change in quantity demanded is smaller than percentage change in price, so demand is inelastic.',
  jamb_econ_39: 'Keynesian multiplier k = 1 / (1 − MPC) = 1 / (1 − 0.8) = 1 / 0.2 = 5.',
  jamb_acct_24: 'Straight-line depreciation = (Cost − Residual Value) / Useful Life = (₦100,000 − ₦10,000) / 5 = ₦90,000 / 5 = ₦18,000 per year.',
  jamb_acct_34: 'Net Profit = Closing Capital + Drawings − Opening Capital = ₦75,000 + ₦10,000 − ₦50,000 = ₦35,000.',
  jamb_geo_4: 'Scale 1:50,000 means 1 cm = 50,000 cm = 500 m = 0.5 km. Therefore 4 cm = 4 × 0.5 km = 2 km.',
  jamb_bio_28: 'Cross Tt × tt gives gametes (T, t) × (t, t) → offspring genotypes: 2 Tt (tall) and 2 tt (dwarf). So 2/4 = 50% tall.',
};

// Also map by normalized question text so explanations work even if Firestore doc IDs differ
const NORMALIZED_TEXT_EXPLANATIONS: Record<string, string> = {};

export function registerTextExplanations(questions: Question[]) {
  for (const q of questions) {
    const exp = q.explanation || QUESTION_EXPLANATIONS[q.id];
    if (exp && q.text) {
      NORMALIZED_TEXT_EXPLANATIONS[q.text.trim().toLowerCase()] = exp;
    }
  }
}

export function getQuestionExplanation(
  q: Pick<Question, 'id' | 'text' | 'explanation'>,
  allBank?: Question[],
): string | undefined {
  if (q.explanation && q.explanation.trim()) return q.explanation.trim();
  if (q.id && QUESTION_EXPLANATIONS[q.id]) return QUESTION_EXPLANATIONS[q.id];
  const norm = (q.text || '').trim().toLowerCase();
  if (norm && NORMALIZED_TEXT_EXPLANATIONS[norm]) return NORMALIZED_TEXT_EXPLANATIONS[norm];
  if (allBank && norm) {
    const matched = allBank.find((b) => (b.text || '').trim().toLowerCase() === norm);
    if (matched) {
      return matched.explanation || QUESTION_EXPLANATIONS[matched.id];
    }
  }
  return undefined;
}
