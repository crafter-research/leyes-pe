import PeLaw.Kernel

/-!
# PeLaw.Logic: Formal arithmetic impossibility proofs for Peruvian statutory rules

Proves that `Ley N.° 32069` (Ley General de Contrataciones Públicas), Articles 89.2 and 89.3,
define an empty (unsatisfiable) interval of legal fines for contracts above the 8 UIT minor-contract
threshold (Art. 34.1) and below 10 UIT (general, 10% cap) or 12.5 UIT (MYPE, 8% cap), because
Art. 89.2 mandates "En ningún caso puede ser inferior a una UIT".

All amounts are expressed in milli-UIT (`1 UIT = 1000`, `8 UIT = 8000`, `10 UIT = 10000`, `12.5 UIT = 12500`).
-/

namespace PeLaw.Logic

/-- Art. 89.2 (general): For any contract amount `c < 10 UIT` (and outside Art. 89.4's `<= 8 UIT` minor-contract exception),
no fine `m` can simultaneously satisfy `m >= 1 UIT` and `m <= 10% * c`. -/
theorem ley32069_art89_2_unsat_range (c m : Nat) (hRange : 8000 < c ∧ c < 10000) :
    ¬ (1000 ≤ m ∧ 10 * m ≤ c) := by
  omega

/-- Concrete instance for a 9 UIT general contract: 10% cap is 0.9 UIT, floor is 1.0 UIT. -/
theorem ley32069_art89_2_unsat_9uit (m : Nat) : ¬ (1000 ≤ m ∧ 10 * m ≤ 9000) := by
  omega

/-- Art. 89.3 (MYPE): For any MYPE contract `8 UIT < c < 12.5 UIT`, no fine `m` can
simultaneously satisfy `m >= 1 UIT` (Art. 89.2 floor) and `m <= 8% * c` (Art. 89.3 cap). -/
theorem ley32069_art89_3_mype_unsat_range (c m : Nat) (hRange : 8000 < c ∧ c < 12500) :
    ¬ (1000 ≤ m ∧ 100 * m ≤ 8 * c) := by
  omega

/-- Concrete instance for a 10 UIT MYPE contract: 8% cap is 0.8 UIT, floor is 1.0 UIT. -/
theorem ley32069_art89_3_mype_unsat_10uit (m : Nat) : ¬ (1000 ≤ m ∧ 100 * m ≤ 80000) := by
  omega

/-- D.S. N.° 016-2024-JUS Art. 130.2 (cap 100 UIT) vs Ley N.° 29733 Art. 40 (statutory cap 10 UIT):
any fine authorized above 10 UIT up to 100 UIT violates the statutory ceiling of Ley N.° 29733 Art. 40. -/
theorem ds016_art130_exceeds_ley29733_art40 : ∃ m : Nat, m ≤ 100 ∧ ¬ (m ≤ 10) := by
  exact ⟨20, by omega, by omega⟩

/-! ## Proyecto de Ley 00721-2026-2031-CD, Art. 4.1 (Tope de Ingreso Máximo Anual, TIMA, de las EPM)

The bill groups water utilities (EPM) by number of connections `c` with closed intervals:
"i) De 100 mil a 1 millón de conexiones - Grande 1, ii) De 40 mil a 100 mil conexiones - Grande 2,
iii) De 15 mil a 40 mil conexiones – Mediana, y iv) Menos de 15 mil conexiones – Pequeña."
Its TIMA table caps the Gerente General (G1) at S/ 261,000 (Grande 1), S/ 235,000 (Grande 2),
S/ 202,000 (Mediana) and S/ 168,000 (Pequeña).
-/

/-- An EPM with exactly 40,000 connections is both Mediana (`15000 ≤ c ≤ 40000`) and Grande 2
(`40000 ≤ c ≤ 100000`), whose Gerente General caps differ (S/ 202,000 vs S/ 235,000). -/
theorem pl00721_tima_overlap_40k (c : Nat) (h : c = 40000) :
    (15000 ≤ c ∧ c ≤ 40000) ∧ (40000 ≤ c ∧ c ≤ 100000) ∧ (202000 : Nat) ≠ 235000 := by
  omega

/-- An EPM with exactly 100,000 connections is both Grande 2 (`40000 ≤ c ≤ 100000`) and Grande 1
(`100000 ≤ c ≤ 1000000`), whose Gerente General caps differ (S/ 235,000 vs S/ 261,000). -/
theorem pl00721_tima_overlap_100k (c : Nat) (h : c = 100000) :
    (40000 ≤ c ∧ c ≤ 100000) ∧ (100000 ≤ c ∧ c ≤ 1000000) ∧ (235000 : Nat) ≠ 261000 := by
  omega

/-- No statutory group covers an EPM with more than 1,000,000 connections: it is neither Pequeña,
Mediana, Grande 2 nor Grande 1, so no TIMA applies to it. -/
theorem pl00721_tima_gap_above_1m (c : Nat) (h : 1000000 < c) :
    ¬ (c < 15000) ∧ ¬ (15000 ≤ c ∧ c ≤ 40000) ∧ ¬ (40000 ≤ c ∧ c ≤ 100000) ∧
    ¬ (100000 ≤ c ∧ c ≤ 1000000) := by
  omega

end PeLaw.Logic
