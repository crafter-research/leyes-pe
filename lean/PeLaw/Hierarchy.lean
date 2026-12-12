import PeLaw.Kernel

/-!
# PeLaw.Hierarchy: defeasible resolution of conflicting Peruvian provisions

Hand-written rank model for `leyes-pe`, following the Constitución Política del Perú de 1993:

* Art. 51: "La Constitución prevalece sobre toda norma legal; la ley, sobre las normas de inferior
  jerarquía, y así sucesivamente."
* Art. 200 inc. 4: leyes, decretos legislativos, decretos de urgencia, tratados (those approved by the
  Congress under art. 56), reglamentos del Congreso, normas regionales de carácter general y ordenanzas
  municipales tienen rango de ley.
* Art. 118 inc. 8 and art. 200 inc. 5: decretos supremos regulate the laws without transgressing them,
  and Ley N.° 29158 (LOPE) art. 11 places resoluciones ministeriales below decretos supremos.

This is a 4-tier constitutional, statutory and regulatory model of the general rank order,
`constitucional > rangoLey > decretoSupremo > resolucionMinisterial`, not an exhaustive list of every
Peruvian instrument. A ley orgánica does not outrank an ordinary ley (both have rango de ley), and an
ordenanza regional has rango de ley, so it is not below a decreto supremo.

Competence boundary (Tribunal Constitucional, STC 00020-2005-PI/TC and later cases): provisions of
different territorial scope (national or one region) are related by competence, not by hierarchy. Across
scopes only the Constitution displaces a provision; a regional ordinance with rango de ley never displaces a
national decreto supremo (nor the reverse), and publication date never decides between scopes. Whether
the matter is national or regional competence is a legal question the model leaves to human review.

`defeats sp a b` is the criterion by which provision `a` displaces provision `b`, or `none` when the
model offers no criterion. Bills (`tier = none`) never displace a norm in force, and `lex specialis`
only applies to the explicit pairs listed in `sp`. The general theorems below are quantified over every
provision and every registry `sp`; `PeLaw.HierarchyCases` instantiates them on SPIJ provisions.

Statutory quotes are witnessed by `VerbatimQuote` / `NumeralQuote`: the article text is
`joinChunks chunks` (consecutive SPIJ literals) and the kernel checks the split only inside the chunk
that holds the quote.
-/

namespace PeLaw.Hierarchy

/-- Rank of a Peruvian provision (Const. 1993, arts. 51, 118 inc. 8 and 200 incs. 4 and 5; Ley N.° 29158,
art. 11). -/
inductive Tier
  | resolucionMinisterial
  | decretoSupremo
  | rangoLey
  | constitucional
  deriving DecidableEq, Repr

def Tier.level : Tier → Nat
  | .resolucionMinisterial => 1
  | .decretoSupremo => 2
  | .rangoLey => 3
  | .constitucional => 4

/-- Territorial scope of the issuing authority. -/
inductive Scope
  | national
  | regional (region : String)
  deriving DecidableEq, Repr

/-- Criterion by which one provision displaces another: higher rank, special rule, later publication. -/
inductive Criterion
  | superior
  | specialis
  | posterior
  deriving DecidableEq, Repr

/-- A provision (`unit` of norm `norm`). `tier = none` is a bill (proyecto de ley), not law yet.
`published` is `fechaPublicacion` from `data/manifest.json` as `YYYYMMDD`; `none` = unverified or bill. -/
structure Prov where
  norm : String
  unit : String
  tier : Option Tier
  scope : Scope
  published : Option Nat
  deriving DecidableEq, Repr

/-- `a` is registered in `sp` as the special rule that displaces the general rule `b`. -/
def isSpecial (sp : List ((String × String) × (String × String))) (a b : Prov) : Bool :=
  sp.contains ((a.norm, a.unit), (b.norm, b.unit))

/-- Pure resolver: the criterion by which `a` displaces `b`, if any. Across territorial scopes only the
Constitution displaces (competence boundary); within one scope: higher rank, registered special rule,
later publication. -/
def defeats (sp : List ((String × String) × (String × String))) (a b : Prov) : Option Criterion :=
  match a.tier, b.tier with
  | some ta, some tb =>
    if a.scope ≠ b.scope then
      if ta = .constitucional ∧ tb.level < ta.level then some .superior else none
    else if tb.level < ta.level then some .superior
    else if ta.level < tb.level then none
    else if isSpecial sp a b && !isSpecial sp b a then some .specialis
    else if isSpecial sp b a then none
    else
      match a.published, b.published with
      | some da, some db => if db < da then some .posterior else none
      | _, _ => none
  | _, _ => none

/-- Some amount authorized up to `upTo` is above the ceiling `cap`. -/
def exceeds (cap upTo : Nat) : Prop := ∃ m, m ≤ upTo ∧ ¬ m ≤ cap

/-- Spanish numerals that appear in the statutory quotes of `PeLaw.HierarchyCases`. -/
def numeral : String → Option Nat
  | "diez" => some 10
  | "cien" => some 100
  | _ => none

/-- An SPIJ article text stored as consecutive short literals, so the kernel never has to reduce
`++` or `==` on a whole multi-kilobyte article (`String` is `ByteArray`-backed). -/
def joinChunks : List String → String
  | [] => ""
  | c :: cs => c ++ joinChunks cs

theorem substring_append_left {needle s : String} (t : String) (h : SubstringOf needle s) :
    SubstringOf needle (t ++ s) := by
  obtain ⟨pre, post, h⟩ := h
  exact ⟨t ++ pre, post, by rw [← h, String.append_assoc, String.append_assoc, String.append_assoc]⟩

theorem substring_append_right {needle s : String} (t : String) (h : SubstringOf needle s) :
    SubstringOf needle (s ++ t) := by
  obtain ⟨pre, post, h⟩ := h
  exact ⟨pre, post ++ t, by rw [← h, String.append_assoc, String.append_assoc, String.append_assoc]⟩

/-- A quote found in one chunk occurs in the whole article text. -/
theorem substring_joinChunks : ∀ (chunks : List String) (i : Nat) (c needle : String),
    listNth chunks i = some c → SubstringOf needle c → SubstringOf needle (joinChunks chunks)
  | [], _, _, _, h, _ => by simp [listNth] at h
  | d :: ds, 0, c, needle, h, hs => by
      simp only [listNth, Option.some.injEq] at h
      subst h
      exact substring_append_right (joinChunks ds) hs
  | d :: ds, i + 1, c, needle, h, hs =>
      substring_append_left d (substring_joinChunks ds i c needle h hs)

/-- Verbatim quote located in chunk `idx` of an SPIJ article text (`joinChunks chunks`) via the split
`pre ++ quote ++ post = chunk`. -/
structure VerbatimQuote where
  chunks : List String
  idx : Nat
  pre : String
  quote : String
  post : String
  deriving Repr

def VerbatimQuote.check (q : VerbatimQuote) : Bool :=
  match listNth q.chunks q.idx with
  | some c => checkSplit q.pre q.quote q.post c
  | none => false

def VerbatimQuote.Holds (q : VerbatimQuote) : Prop :=
  SubstringOf q.quote (joinChunks q.chunks)

/-- Verbatim quote whose Spanish numeral `word` (split `wPre ++ word ++ wPost = quote`) reads as `value`. -/
structure NumeralQuote extends VerbatimQuote where
  wPre : String
  word : String
  wPost : String
  value : Nat
  deriving Repr

def NumeralQuote.check (q : NumeralQuote) : Bool :=
  q.toVerbatimQuote.check && checkSplit q.wPre q.word q.wPost q.quote && numeral q.word == some q.value

def NumeralQuote.Holds (q : NumeralQuote) : Prop :=
  SubstringOf q.quote (joinChunks q.chunks) ∧ SubstringOf q.word q.quote ∧ numeral q.word = some q.value

theorem VerbatimQuote.check_sound {q : VerbatimQuote} (h : q.check = true) : q.Holds := by
  unfold VerbatimQuote.check at h
  unfold VerbatimQuote.Holds
  cases hc : listNth q.chunks q.idx with
  | none => simp [hc] at h
  | some c =>
    simp only [hc] at h
    exact substring_joinChunks q.chunks q.idx c q.quote hc (checkSplit_sound h)

theorem NumeralQuote.check_sound {q : NumeralQuote} (h : q.check = true) : q.Holds := by
  simp only [NumeralQuote.check, Bool.and_eq_true, beq_iff_eq] at h
  exact ⟨VerbatimQuote.check_sound h.1.1, checkSplit_sound h.1.2, h.2⟩

theorem exceeds_iff (cap upTo : Nat) : exceeds cap upTo ↔ cap < upTo := by
  constructor
  · intro ⟨m, hm, hcap⟩
    omega
  · intro h
    exact ⟨upTo, Nat.le_refl upTo, by omega⟩

/-- Higher rank wins within one territorial scope, and the Constitution wins across scopes, whatever the
publication dates or the special-rule registry. -/
theorem superior_dominates (sp : List ((String × String) × (String × String))) (a b : Prov)
    (ta tb : Tier) (ha : a.tier = some ta) (hb : b.tier = some tb) (h : tb.level < ta.level)
    (hs : a.scope = b.scope ∨ ta = .constitucional) :
    defeats sp a b = some .superior := by
  by_cases hsc : a.scope = b.scope
  · simp [defeats, ha, hb, hsc, h]
  · have hc : ta = .constitucional := hs.resolve_left hsc
    subst hc
    simp [defeats, ha, hb, hsc, h]

/-- A lower-ranked provision never displaces a higher-ranked one, in any scope, even if it is newer or
registered as special. -/
theorem inferior_never_wins (sp : List ((String × String) × (String × String))) (a b : Prov)
    (ta tb : Tier) (ha : a.tier = some ta) (hb : b.tier = some tb) (h : ta.level < tb.level) :
    defeats sp a b = none := by
  unfold defeats
  simp only [ha, hb]
  by_cases hsc : a.scope = b.scope
  · have h' : ¬ tb.level < ta.level := Nat.lt_asymm h
    simp [hsc, h, h']
  · have hn : ¬ (ta = .constitucional ∧ tb.level < ta.level) := fun hc => Nat.lt_asymm h hc.2
    rw [ite_eq_left hsc, ite_eq_right hn]

/-- Competence boundary (STC 00020-2005-PI/TC): across territorial scopes, nothing below the
Constitution displaces anything, whatever the ranks, dates or special-rule registry. -/
theorem no_cross_scope_below_constitutional (sp : List ((String × String) × (String × String)))
    (a b : Prov) (ta tb : Tier) (ha : a.tier = some ta) (hb : b.tier = some tb) (hs : a.scope ≠ b.scope)
    (hc : ta ≠ .constitucional) :
    defeats sp a b = none := by
  unfold defeats
  simp only [ha, hb]
  rw [ite_eq_left hs, ite_eq_right (fun h => hc h.1)]

/-- At equal rank, a provision of another territorial scope never wins (in particular a newer ordenanza
regional never displaces a national ley by publication date). -/
theorem no_posterior_across_scope (sp : List ((String × String) × (String × String))) (a b : Prov)
    (ta tb : Tier) (ha : a.tier = some ta) (hb : b.tier = some tb) (hl : ta.level = tb.level)
    (hs : a.scope ≠ b.scope) :
    defeats sp a b = none := by
  unfold defeats
  simp only [ha, hb]
  rw [ite_eq_left hs, ite_eq_right (fun h => absurd h.2 (by omega))]

/-- Regression: a regional ordinance with rango de ley and a national decreto supremo never displace each
other; their conflict is one of competence, outside the rank order. -/
theorem regional_ordinance_vs_national_ds (sp : List ((String × String) × (String × String)))
    (a b : Prov) (r : String) (ha : a.tier = some .rangoLey) (hb : b.tier = some .decretoSupremo)
    (hsa : a.scope = .regional r) (hsb : b.scope = .national) :
    defeats sp a b = none ∧ defeats sp b a = none := by
  have hs : a.scope ≠ b.scope := by
    rw [hsa, hsb]
    exact Scope.noConfusion
  exact ⟨no_cross_scope_below_constitutional sp a b _ _ ha hb hs (by decide),
    no_cross_scope_below_constitutional sp b a _ _ hb ha (Ne.symm hs) (by decide)⟩

/-- Regression: a newer resolución ministerial never displaces an older decreto supremo of the same
scope; the decreto supremo prevails by rank (Ley N.° 29158, art. 11), not by date. -/
theorem newer_rm_never_defeats_older_ds (sp : List ((String × String) × (String × String)))
    (a b : Prov) (da db : Nat) (ha : a.tier = some .resolucionMinisterial)
    (hb : b.tier = some .decretoSupremo) (hs : a.scope = b.scope) (_hpa : a.published = some da)
    (_hpb : b.published = some db) (_hnew : db < da) :
    defeats sp a b = none ∧ defeats sp b a = some .superior :=
  ⟨inferior_never_wins sp a b _ _ ha hb (by decide),
    superior_dominates sp b a _ _ hb ha (by decide) (Or.inl hs.symm)⟩

/-- A bill (proyecto de ley) never displaces anything. -/
theorem bill_never_defeats (sp : List ((String × String) × (String × String))) (a b : Prov)
    (h : a.tier = none) : defeats sp a b = none := by
  simp [defeats, h]

/-- A bill (proyecto de ley) is never displaced either: it is not a norm in force. -/
theorem bill_never_defeated (sp : List ((String × String) × (String × String))) (a b : Prov)
    (h : b.tier = none) : defeats sp a b = none := by
  unfold defeats
  cases a.tier <;> simp [h]

/-- No provision displaces itself. -/
theorem defeats_irrefl (sp : List ((String × String) × (String × String))) (a : Prov) :
    defeats sp a a = none := by
  unfold defeats
  cases a.tier with
  | none => rfl
  | some t =>
    cases a.published <;> simp

/-- The resolver never lets two provisions displace each other. -/
theorem defeats_asymm (sp : List ((String × String) × (String × String))) (a b : Prov) (c : Criterion)
    (h : defeats sp a b = some c) : defeats sp b a = none := by
  unfold defeats at h ⊢
  cases ha : a.tier with
  | none => simp [ha] at h
  | some ta =>
    cases hb : b.tier with
    | none => simp [ha, hb] at h
    | some tb =>
      simp only [ha, hb] at h ⊢
      by_cases h3 : a.scope = b.scope
      · simp only [h3, ne_eq, not_true_eq_false, ite_false] at h ⊢
        by_cases h1 : tb.level < ta.level
        · simp [Nat.lt_asymm h1, h1]
        · by_cases h2 : ta.level < tb.level
          · simp [h1, h2] at h
          · have hl : ta.level = tb.level := by omega
            simp only [hl, Nat.lt_irrefl, ite_false] at h ⊢
            cases hab : isSpecial sp a b <;> cases hba : isSpecial sp b a <;>
              cases hpa : a.published <;> cases hpb : b.published <;> simp_all <;> omega
      · have h3' : b.scope ≠ a.scope := Ne.symm h3
        rw [ite_eq_left h3] at h
        rw [ite_eq_left h3']
        by_cases hc : ta = .constitucional ∧ tb.level < ta.level
        · have hn : ¬ (tb = .constitucional ∧ ta.level < tb.level) := fun hb' => Nat.lt_asymm hc.2 hb'.2
          rw [ite_eq_right hn]
        · rw [ite_eq_right hc] at h
          exact absurd h (by simp)

end PeLaw.Hierarchy
