/-!
# PeLaw Kernel: formal verification of Peruvian statutory structure and faults

Hand-written Lean 4 kernel for `leyes-pe` (Crafter Research, Lima).
All generated theorems in `PeLaw.Refs` and `PeLaw.Faults` are verified strictly
by Lean's kernel via `decide +kernel` (zero `native_decide`, zero `sorry`).
-/

namespace PeLaw

inductive Status where
  | inForce
  | repealed
  | omitted
  | notYetInForce
  deriving DecidableEq, Repr, Inhabited

structure Art where
  num : String
  status : Status
  subs : List (String × Status) := []
  deriving DecidableEq, Repr, Inhabited

structure Law where
  id : String
  spijId : String
  status : Status
  arts : List Art
  deriving DecidableEq, Repr, Inhabited

/-- Position-indexed lookup in a list (avoids O(n) scan during kernel reduction). -/
def listNth {α : Type} : List α → Nat → Option α
  | [], _ => none
  | x :: _, 0 => some x
  | _ :: xs, n + 1 => listNth xs n

theorem listNth_mem {α : Type} : ∀ (l : List α) (i : Nat) (x : α), listNth l i = some x → x ∈ l
  | [], _, _, h => by simp [listNth] at h
  | y :: _, 0, x, h => by
      simp only [listNth, Option.some.injEq] at h
      subst h
      exact List.mem_cons.2 (Or.inl rfl)
  | _ :: ys, i + 1, x, h => by
      simp only [listNth] at h
      exact List.mem_cons.2 (Or.inr (listNth_mem ys i x h))

/-- A subdivision `path` is live inside article `a`. -/
def Art.subLive (a : Art) (path : String) : Prop :=
  path = "" ∨ (path, Status.inForce) ∈ a.subs

/-- Law `l` is in force and contains an in-force article `artNum` (and subdivision `subPath`). -/
def LawLive (l : Law) (artNum : String) (subPath : String) : Prop :=
  l.status = Status.inForce ∧ ∃ a ∈ l.arts, a.num = artNum ∧ a.status = Status.inForce ∧ a.subLive subPath

/-- A resolved cross-reference carrying exact list indices for O(1) kernel checking. -/
structure Ref where
  srcLaw : String
  srcArt : String
  dstLaw : Law
  dstArtIdx : Nat
  dstArtNum : String
  dstSubIdx : Option Nat := none
  dstSubPath : String := ""
  deriving Repr, Inhabited

def Ref.checkLive (r : Ref) : Bool :=
  if r.dstLaw.status != Status.inForce then false
  else
    match listNth r.dstLaw.arts r.dstArtIdx with
    | none => false
    | some a =>
      if a.num != r.dstArtNum || a.status != Status.inForce then false
      else if r.dstSubPath == "" then true
      else
        match r.dstSubIdx with
        | none => false
        | some si =>
          match listNth a.subs si with
          | none => false
          | some sub => sub.1 == r.dstSubPath && sub.2 == Status.inForce

theorem Ref.checkLive_sound {r : Ref} (h : r.checkLive = true) :
    LawLive r.dstLaw r.dstArtNum r.dstSubPath := by
  unfold Ref.checkLive at h
  cases hlaw : r.dstLaw.status <;> simp [hlaw] at h
  cases hnth : listNth r.dstLaw.arts r.dstArtIdx with
  | none => simp [hnth] at h
  | some a =>
    simp [hnth] at h
    have ha_mem : a ∈ r.dstLaw.arts := listNth_mem r.dstLaw.arts r.dstArtIdx a hnth
    by_cases hnum : a.num = r.dstArtNum
    · by_cases hast : a.status = Status.inForce
      · refine ⟨hlaw, a, ha_mem, hnum, hast, ?_⟩
        by_cases hsub : r.dstSubPath = ""
        · exact Or.inl hsub
        · simp [hnum, hast, hsub] at h
          cases hsi : r.dstSubIdx with
          | none => simp [hsi] at h
          | some si =>
            simp [hsi] at h
            cases hsn : listNth a.subs si with
            | none => simp [hsn] at h
            | some sub =>
              simp [hsn] at h
              rcases h with ⟨h1, h2⟩
              have hsub_mem : sub ∈ a.subs := listNth_mem a.subs si sub hsn
              have heq : sub = (r.dstSubPath, Status.inForce) := by
                cases sub
                simp_all
              rw [heq] at hsub_mem
              exact Or.inr hsub_mem
      · simp [hnum, hast] at h
    · simp [hnum] at h

theorem refs_all_sound {xs : List Ref} (h : xs.all Ref.checkLive = true) :
    ∀ r ∈ xs, LawLive r.dstLaw r.dstArtNum r.dstSubPath := by
  intro r hr
  exact Ref.checkLive_sound (List.all_eq_true.mp h r hr)

/-- Witness that `needle` occurs verbatim inside `hay` via explicit split `pre ++ needle ++ post = hay`. -/
def SubstringOf (needle hay : String) : Prop :=
  ∃ pre post : String, pre ++ needle ++ post = hay

def checkSplit (pre needle post hay : String) : Bool :=
  (pre ++ needle ++ post) == hay

theorem checkSplit_sound {pre needle post hay : String} (h : checkSplit pre needle post hay = true) :
    SubstringOf needle hay :=
  ⟨pre, post, beq_iff_eq.mp h⟩

/-- Characters of a Peruvian statutory enumeration marker (`a)`, `ii)`, `1.1)`, `b.3)`, `I)`, `C)`, `IV)`). -/
def isMarkLower (c : Char) : Bool := ('a' ≤ c && c ≤ 'z') || c == 'ñ'

def isMarkUpper (c : Char) : Bool := ('A' ≤ c && c ≤ 'Z') || c == 'Ñ'

def isEnumTokenChar (c : Char) : Bool :=
  c.isDigit || c == '.' || isMarkLower c || isMarkUpper c

/-- An uppercase letter that is not a Roman digit (`I`, `V`, `X`). -/
def isNonRomanUpper (c : Char) : Bool :=
  isMarkUpper c && !(c == 'I' || c == 'V' || c == 'X')

/-- A token of `n` marker characters (`ups` uppercase letters, `lo` = has lowercase letters,
`nr` = has a non-Roman uppercase letter) is an enumeration marker when it has 1..7 characters and is
lowercase/numeric (`a`, `ii`, `b.1`, `12`), a single uppercase letter (`I`, `C`, `A.1`), or an uppercase
Roman numeral of up to four letters (`IV`, `XII`). Mixed-case words (`Ley`) and acronyms (`SUNAT`) are not. -/
def markValid (n ups : Nat) (lo nr : Bool) : Bool :=
  1 ≤ n && n ≤ 7 && (ups == 0 || (!lo && (ups == 1 || (!nr && ups ≤ 4))))

def isDelimSep (c : Char) : Bool :=
  c == ' ' || c == '\n' || c == '\t' || c == ',' || c == ';' || c == ':' || c == '"' || c == '“'

/-- Check whether parentheses `()` fail to balance, ignoring the closing `)` of enumeration markers that
start a line or follow whitespace/punctuation, including the spaced form `d )`.
State: depth `d`; `sep` = inside a token that began after a separator; token counters `n ups lo nr`;
`gap` = exactly one space followed a valid marker token. -/
def delimsUnbalancedAux : List Char → Nat → Bool → Nat → Nat → Bool → Bool → Bool → Bool
  | [], d, _, _, _, _, _, _ => d != 0
  | c :: cs, d, sep, n, ups, lo, nr, gap =>
    if c == '(' then delimsUnbalancedAux cs (d + 1) true 0 0 false false false
    else if c == ')' then
      match d with
      | 0 =>
        if sep && markValid n ups lo nr then
          delimsUnbalancedAux cs 0 false 0 0 false false false
        else
          true
      | d' + 1 => delimsUnbalancedAux cs d' false 0 0 false false false
    else if c == ' ' && sep && !gap && markValid n ups lo nr then
      delimsUnbalancedAux cs d true n ups lo nr true
    else if isDelimSep c then
      delimsUnbalancedAux cs d true 0 0 false false false
    else if sep && isEnumTokenChar c then
      let up := if isMarkUpper c then 1 else 0
      if gap then
        delimsUnbalancedAux cs d true 1 up (isMarkLower c) (isNonRomanUpper c) false
      else
        delimsUnbalancedAux cs d true (n + 1) (ups + up) (lo || isMarkLower c) (nr || isNonRomanUpper c) false
    else
      delimsUnbalancedAux cs d false 0 0 false false false

def delimsUnbalanced (s : String) : Bool :=
  delimsUnbalancedAux s.toList 0 true 0 0 false false false

inductive Family where
  | reference
  | numbering
  | wording
  | logic
  | outdated
  deriving DecidableEq, Repr, Inhabited

inductive FaultKind where
  | missingArt
  | repealedArt
  | repealedLaw
  | duplicateArt
  | skippedArt
  | unbalancedDelims
  | staleAgency
  | circularDef
  deriving DecidableEq, Repr, Inhabited

def FaultKind.family : FaultKind → Family
  | .missingArt | .repealedArt | .repealedLaw => .reference
  | .duplicateArt | .skippedArt => .numbering
  | .unbalancedDelims => .wording
  | .circularDef => .logic
  | .staleAgency => .outdated

/-- Machine-checked formal witness for a statutory finding. -/
inductive Evidence where
  | missingArt (dstLaw : Law) (targetNum : String) (pre quote post artText : String)
  | repealedArt (dstLaw : Law) (idx : Nat) (targetNum : String) (pre quote post artText : String)
  | repealedLaw (dstLaw : Law) (pre quote post artText : String)
  | duplicateArt (law : Law) (num : String)
  | skippedArt (law : Law) (prevIdx nextIdx : Nat) (prevNum nextNum missingNum : String)
  | unbalancedDelims (artText : String)
  | staleAgency (aPre agency aPost quote : String) (qPre qPost artText : String)
  | verbatimQuote (pre quote post artText : String)
  deriving Repr

def Evidence.check : Evidence → Bool
  | .missingArt dstLaw targetNum pre quote post artText =>
      checkSplit pre quote post artText &&
      dstLaw.arts.all (fun a => a.num != targetNum)
  | .repealedArt dstLaw idx targetNum pre quote post artText =>
      checkSplit pre quote post artText &&
      match listNth dstLaw.arts idx with
      | some a => a.num == targetNum && a.status == Status.repealed
      | none => false
  | .repealedLaw dstLaw pre quote post artText =>
      checkSplit pre quote post artText &&
      (dstLaw.status == Status.repealed)
  | .duplicateArt law num =>
      2 <= (law.arts.filter (fun a => a.num == num)).length
  | .skippedArt law prevIdx nextIdx prevNum nextNum missingNum =>
      (match listNth law.arts prevIdx with | some a => a.num == prevNum | none => false) &&
      (match listNth law.arts nextIdx with | some a => a.num == nextNum | none => false) &&
      law.arts.all (fun a => a.num != missingNum)
  | .unbalancedDelims artText =>
      delimsUnbalanced artText
  | .staleAgency aPre agency aPost quote qPre qPost artText =>
      checkSplit aPre agency aPost quote &&
      checkSplit qPre quote qPost artText
  | .verbatimQuote pre quote post artText =>
      checkSplit pre quote post artText

/-- Proposition certified when `Evidence.check e = true`. -/
def Evidence.Holds : Evidence → Prop
  | .missingArt dstLaw targetNum _ quote _ artText =>
      SubstringOf quote artText ∧ ∀ a ∈ dstLaw.arts, a.num ≠ targetNum
  | .repealedArt dstLaw _ targetNum _ quote _ artText =>
      SubstringOf quote artText ∧ ∃ a ∈ dstLaw.arts, a.num = targetNum ∧ a.status = Status.repealed
  | .repealedLaw dstLaw _ quote _ artText =>
      SubstringOf quote artText ∧ dstLaw.status = Status.repealed
  | .duplicateArt law num =>
      2 ≤ (law.arts.filter (fun a => a.num == num)).length
  | .skippedArt law _ _ prevNum nextNum missingNum =>
      (∃ a ∈ law.arts, a.num = prevNum) ∧
      (∃ b ∈ law.arts, b.num = nextNum) ∧
      (∀ c ∈ law.arts, c.num ≠ missingNum)
  | .unbalancedDelims artText =>
      delimsUnbalanced artText = true
  | .staleAgency _ agency _ quote _ _ artText =>
      SubstringOf agency quote ∧ SubstringOf quote artText
  | .verbatimQuote _ quote _ artText =>
      SubstringOf quote artText

theorem Evidence.check_sound {e : Evidence} (h : e.check = true) : e.Holds := by
  cases e with
  | missingArt dstLaw targetNum pre quote post artText =>
    simp only [Evidence.check, Bool.and_eq_true, List.all_eq_true, bne_iff_ne, ne_eq] at h
    exact ⟨checkSplit_sound h.1, h.2⟩
  | repealedArt dstLaw idx targetNum pre quote post artText =>
    simp only [Evidence.check, Bool.and_eq_true] at h
    rcases h with ⟨hm, hlookup⟩
    cases hnth : listNth dstLaw.arts idx with
    | none => simp [hnth] at hlookup
    | some a =>
      simp [hnth] at hlookup
      exact ⟨checkSplit_sound hm, a, listNth_mem dstLaw.arts idx a hnth, hlookup.1, hlookup.2⟩
  | repealedLaw dstLaw pre quote post artText =>
    simp only [Evidence.check, Bool.and_eq_true, beq_iff_eq] at h
    exact ⟨checkSplit_sound h.1, h.2⟩
  | duplicateArt law num =>
    simp only [Evidence.check, decide_eq_true_eq] at h
    exact h
  | skippedArt law prevIdx nextIdx prevNum nextNum missingNum =>
    simp only [Evidence.check, Bool.and_eq_true, List.all_eq_true, bne_iff_ne, ne_eq] at h
    rcases h with ⟨⟨hp, hn⟩, hmiss⟩
    cases h1 : listNth law.arts prevIdx with
    | none => simp [h1] at hp
    | some a =>
      simp [h1] at hp
      cases h2 : listNth law.arts nextIdx with
      | none => simp [h2] at hn
      | some b =>
        simp [h2] at hn
        exact ⟨⟨a, listNth_mem law.arts prevIdx a h1, hp⟩,
               ⟨b, listNth_mem law.arts nextIdx b h2, hn⟩,
               hmiss⟩
  | unbalancedDelims artText =>
    exact h
  | staleAgency aPre agency aPost quote qPre qPost artText =>
    simp only [Evidence.check, Bool.and_eq_true] at h
    exact ⟨checkSplit_sound h.1, checkSplit_sound h.2⟩
  | verbatimQuote pre quote post artText =>
    exact checkSplit_sound h

end PeLaw
