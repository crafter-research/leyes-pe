import PeLaw.Kernel
import PeLaw.Data.D00
import PeLaw.Data.D02
import PeLaw.Data.D03
import PeLaw.Data.D04
import PeLaw.Data.D05
import PeLaw.Data.D06
import PeLaw.Data.D07

namespace PeLaw.Faults.F01
open PeLaw
open PeLaw.Data.D00
open PeLaw.Data.D02
open PeLaw.Data.D03
open PeLaw.Data.D04
open PeLaw.Data.D05
open PeLaw.Data.D06
open PeLaw.Data.D07

/-- duplicateArt in DL-635 Art. 1: Duplicate article designation '1' (5 occurrences) in DL-635 -/
def ev_F_34f502fbd1 : Evidence := Evidence.duplicateArt law_DL_635 "1"
theorem fault_F_34f502fbd1_ok : ev_F_34f502fbd1.check = true := by decide +kernel
theorem fault_F_34f502fbd1_holds : ev_F_34f502fbd1.Holds := Evidence.check_sound fault_F_34f502fbd1_ok

/-- duplicateArt in DL-635 Art. 2: Duplicate article designation '2' (3 occurrences) in DL-635 -/
def ev_F_2746fc0c64 : Evidence := Evidence.duplicateArt law_DL_635 "2"
theorem fault_F_2746fc0c64_ok : ev_F_2746fc0c64.check = true := by decide +kernel
theorem fault_F_2746fc0c64_holds : ev_F_2746fc0c64.Holds := Evidence.check_sound fault_F_2746fc0c64_ok

/-- duplicateArt in DL-635 Art. 224: Duplicate article designation '224' (2 occurrences) in DL-635 -/
def ev_F_1f9ee7bdb4 : Evidence := Evidence.duplicateArt law_DL_635 "224"
theorem fault_F_1f9ee7bdb4_ok : ev_F_1f9ee7bdb4.check = true := by decide +kernel
theorem fault_F_1f9ee7bdb4_holds : ev_F_1f9ee7bdb4.Holds := Evidence.check_sound fault_F_1f9ee7bdb4_ok

/-- duplicateArt in DL-635 Art. 296-B: Duplicate article designation '296-B' (2 occurrences) in DL-635 -/
def ev_F_05c1ea3d75 : Evidence := Evidence.duplicateArt law_DL_635 "296-B"
theorem fault_F_05c1ea3d75_ok : ev_F_05c1ea3d75.check = true := by decide +kernel
theorem fault_F_05c1ea3d75_holds : ev_F_05c1ea3d75.Holds := Evidence.check_sound fault_F_05c1ea3d75_ok

/-- duplicateArt in DL-635 Art. 323: Duplicate article designation '323' (3 occurrences) in DL-635 -/
def ev_F_2413eb977e : Evidence := Evidence.duplicateArt law_DL_635 "323"
theorem fault_F_2413eb977e_ok : ev_F_2413eb977e.check = true := by decide +kernel
theorem fault_F_2413eb977e_holds : ev_F_2413eb977e.Holds := Evidence.check_sound fault_F_2413eb977e_ok

/-- duplicateArt in DS-133-2013-EF Art. 2: Duplicate article designation '2' (2 occurrences) in DS-133-2013-EF -/
def ev_F_ae3f6e60b0 : Evidence := Evidence.duplicateArt law_DS_133_2013_EF "2"
theorem fault_F_ae3f6e60b0_ok : ev_F_ae3f6e60b0.check = true := by decide +kernel
theorem fault_F_ae3f6e60b0_holds : ev_F_ae3f6e60b0.Holds := Evidence.check_sound fault_F_ae3f6e60b0_ok

/-- duplicateArt in OR-PIURA-H1459436 Art. 2: Duplicate article designation '2' (2 occurrences) in OR-PIURA-H1459436 -/
def ev_F_b044b05531 : Evidence := Evidence.duplicateArt law_OR_PIURA_H1459436 "2"
theorem fault_F_b044b05531_ok : ev_F_b044b05531.check = true := by decide +kernel
theorem fault_F_b044b05531_holds : ev_F_b044b05531.Holds := Evidence.check_sound fault_F_b044b05531_ok

/-- skippedArt in DS-156-2004-EF Art. 79: Skipped article number 80 between Art. 79 and Art. 81 in DS-156-2004-EF -/
def ev_F_ba3e613ffa : Evidence := Evidence.skippedArt law_DS_156_2004_EF 83 84 "79" "81" "80"
theorem fault_F_ba3e613ffa_ok : ev_F_ba3e613ffa.check = true := by decide +kernel
theorem fault_F_ba3e613ffa_holds : ev_F_ba3e613ffa.Holds := Evidence.check_sound fault_F_ba3e613ffa_ok

/-- skippedArt in LEY-26702 Art. 204: Skipped article number 205 between Art. 204 and Art. 206 in LEY-26702 -/
def ev_F_e0808367f4 : Evidence := Evidence.skippedArt law_LEY_26702 208 209 "204" "206" "205"
theorem fault_F_e0808367f4_ok : ev_F_e0808367f4.check = true := by decide +kernel
theorem fault_F_e0808367f4_holds : ev_F_e0808367f4.Holds := Evidence.check_sound fault_F_e0808367f4_ok

/-- skippedArt in OR-PIURA-H1459435 Art. 6: Skipped article number 7 between Art. 6 and Art. 8 in OR-PIURA-H1459435 -/
def ev_F_00eba19cb8 : Evidence := Evidence.skippedArt law_OR_PIURA_H1459435 6 7 "6" "8" "7"
theorem fault_F_00eba19cb8_ok : ev_F_00eba19cb8.check = true := by decide +kernel
theorem fault_F_00eba19cb8_holds : ev_F_00eba19cb8.Holds := Evidence.check_sound fault_F_00eba19cb8_ok

/-- staleAgency in LEY-26487 Art. 14: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 14 of LEY-26487. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_2c95a9a7ed : Evidence := Evidence.staleAgency "e) Destitución por el " "Consejo Nacional de la Magistratura" "." "e) Destitución por el Consejo Nacional de la Magistratura." "" "" "e) Destitución por el Consejo Nacional de la Magistratura."
theorem fault_F_2c95a9a7ed_ok : ev_F_2c95a9a7ed.check = true := by decide +kernel
theorem fault_F_2c95a9a7ed_holds : ev_F_2c95a9a7ed.Holds := Evidence.check_sound fault_F_2c95a9a7ed_ok

/-- staleAgency in LEY-26520 Art. 21: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 21 of LEY-26520. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_1c1efc4aec : Evidence := Evidence.staleAgency "os del Tribunal Constitucional, miembros del " "Consejo Nacional de la Magistratura" ", Vocales de la Corte Suprema, Fiscales Supre" "os del Tribunal Constitucional, miembros del Consejo Nacional de la Magistratura, Vocales de la Corte Suprema, Fiscales Supre" "Dicha apertura no rige para la Presidencia de la República, representantes al Congreso, Ministros de Estado, miembr" "mos, Contralor General, miembros del Jurado Nacional de Elecciones, Jefe de la Oficina de Procesos Electorales y Jefe de la Oficina de Identificación y Registro Civil." "Dicha apertura no rige para la Presidencia de la República, representantes al Congreso, Ministros de Estado, miembros del Tribunal Constitucional, miembros del Consejo Nacional de la Magistratura, Vocales de la Corte Suprema, Fiscales Supremos, Contralor General, miembros del Jurado Nacional de Elecciones, Jefe de la Oficina de Procesos Electorales y Jefe de la Oficina de Identificación y Registro Civil."
theorem fault_F_1c1efc4aec_ok : ev_F_1c1efc4aec.check = true := by decide +kernel
theorem fault_F_1c1efc4aec_holds : ev_F_1c1efc4aec.Holds := Evidence.check_sound fault_F_1c1efc4aec_ok

/-- staleAgency in LEY-26887 Art. 262-A: Obsolete institution 'CONASEV' cited in live Art. 262-A of LEY-26887. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_1c38dd5d21 : Evidence := Evidence.staleAgency "era y en el Portal del Mercado de Valores de " "CONASEV" ". Adicionalmente, podrán utilizarse otros med" "era y en el Portal del Mercado de Valores de CONASEV. Adicionalmente, podrán utilizarse otros med" "Dicha difusión deberá ser efectuada en la página web de la sociedad si la tuvi" "ios de difusión masiva." "Dicha difusión deberá ser efectuada en la página web de la sociedad si la tuviera y en el Portal del Mercado de Valores de CONASEV. Adicionalmente, podrán utilizarse otros medios de difusión masiva."
theorem fault_F_1c38dd5d21_ok : ev_F_1c38dd5d21.check = true := by decide +kernel
theorem fault_F_1c38dd5d21_holds : ev_F_1c38dd5d21.Holds := Evidence.check_sound fault_F_1c38dd5d21_ok

/-- staleAgency in LEY-27287 Art. 265: Obsolete institution 'CONASEV' cited in live Art. 265 of LEY-27287. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_45ded65273 : Evidence := Evidence.staleAgency "nido y formalidades que autorice o señale la " "CONASEV" "." "nido y formalidades que autorice o señale la CONASEV." "265.2 Las Obligaciones que se emitan dentro de los procesos de titulización de activos tendrán el conte" "" "265.2 Las Obligaciones que se emitan dentro de los procesos de titulización de activos tendrán el contenido y formalidades que autorice o señale la CONASEV."
theorem fault_F_45ded65273_ok : ev_F_45ded65273.check = true := by decide +kernel
theorem fault_F_45ded65273_holds : ev_F_45ded65273.Holds := Evidence.check_sound fault_F_45ded65273_ok

/-- staleAgency in LEY-27337 Art. 28: Obsolete institution 'PROMUDEH' cited in live Art. 28 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_69ac7b51e4 : Evidence := Evidence.staleAgency "omoción de la Mujer y del Desarrollo Humano (" "PROMUDEH" ") dirige el sistema como Ente Rector. La ejec" "omoción de la Mujer y del Desarrollo Humano (PROMUDEH) dirige el sistema como Ente Rector. La ejec" "El Ministerio de Pr" "ución de planes y programas, la aplicación de medidas de atención que coordina, así como la investigación tutelar y las medidas de protección, se ubican en el ámbito administrativo." "El Ministerio de Promoción de la Mujer y del Desarrollo Humano (PROMUDEH) dirige el sistema como Ente Rector. La ejecución de planes y programas, la aplicación de medidas de atención que coordina, así como la investigación tutelar y las medidas de protección, se ubican en el ámbito administrativo."
theorem fault_F_69ac7b51e4_ok : ev_F_69ac7b51e4.check = true := by decide +kernel
theorem fault_F_69ac7b51e4_holds : ev_F_69ac7b51e4.Holds := Evidence.check_sound fault_F_69ac7b51e4_ok

/-- staleAgency in LEY-27337 Art. 37: Obsolete institution 'PROMUDEH' cited in live Art. 37 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_b2627c5b1a : Evidence := Evidence.staleAgency "El " "PROMUDEH" " promueve y coordina los programas de prevenc" "El PROMUDEH promueve y coordina los programas de prevenc" "" "ión, tratamiento y rehabilitación de estos niños y adolescentes entre los sectores público y privado." "El PROMUDEH promueve y coordina los programas de prevención, tratamiento y rehabilitación de estos niños y adolescentes entre los sectores público y privado."
theorem fault_F_b2627c5b1a_ok : ev_F_b2627c5b1a.check = true := by decide +kernel
theorem fault_F_b2627c5b1a_holds : ev_F_b2627c5b1a.Holds := Evidence.check_sound fault_F_b2627c5b1a_ok

/-- staleAgency in LEY-27809 Art. 133: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 133 of LEY-27809. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_d261337630 : Evidence := Evidence.staleAgency " deberá poner lo actuado en conocimiento del " "Consejo Nacional de la Magistratura" ", así como de la Oficina de Control de la Mag" " deberá poner lo actuado en conocimiento del Consejo Nacional de la Magistratura, así como de la Oficina de Control de la Mag" "133.3 En los casos de las resoluciones judiciales referidas a acciones de garantía o medidas cautelares en materia concursal que no hayan sido expedidas por los órganos jurisdiccionales señalados en el numeral 133.1 precedente, o que hayan sido tramitadas en vías procesales distintas a la indicada en el numeral 133.2 precedente, el INDECOPI" "istratura respectiva para que de oficio inicie el proceso disciplinario correspondiente." "133.3 En los casos de las resoluciones judiciales referidas a acciones de garantía o medidas cautelares en materia concursal que no hayan sido expedidas por los órganos jurisdiccionales señalados en el numeral 133.1 precedente, o que hayan sido tramitadas en vías procesales distintas a la indicada en el numeral 133.2 precedente, el INDECOPI deberá poner lo actuado en conocimiento del Consejo Nacional de la Magistratura, así como de la Oficina de Control de la Magistratura respectiva para que de oficio inicie el proceso disciplinario correspondiente."
theorem fault_F_d261337630_ok : ev_F_d261337630.check = true := by decide +kernel
theorem fault_F_d261337630_holds : ev_F_d261337630.Holds := Evidence.check_sound fault_F_d261337630_ok

/-- staleAgency in LEY-30057 Art. 52: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 52 of LEY-30057. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_4fc9474adf : Evidence := Evidence.staleAgency "5) Miembros del " "Consejo Nacional de la Magistratura" "." "5) Miembros del Consejo Nacional de la Magistratura." "" "" "5) Miembros del Consejo Nacional de la Magistratura."
theorem fault_F_4fc9474adf_ok : ev_F_4fc9474adf.check = true := by decide +kernel
theorem fault_F_4fc9474adf_holds : ev_F_4fc9474adf.Holds := Evidence.check_sound fault_F_4fc9474adf_ok

/-- missingArt in DL-654 Art. 114: Cites Art. 285 of CON-1993, which does not exist in CON-1993 -/
def ev_F_5a367821fa : Evidence := Evidence.missingArt law_CON_1993 "285" "Artículo 114.- El personal de seguridad se rige por un reglamento especial. Porta armas reglamentarias para el cumplimiento de sus " "funciones, observándose lo dispuesto por el artículo 285 de la Constitución Política del Perú." "" "Artículo 114.- El personal de seguridad se rige por un reglamento especial. Porta armas reglamentarias para el cumplimiento de sus funciones, observándose lo dispuesto por el artículo 285 de la Constitución Política del Perú."
theorem fault_F_5a367821fa_ok : ev_F_5a367821fa.check = true := by decide +kernel
theorem fault_F_5a367821fa_holds : ev_F_5a367821fa.Holds := Evidence.check_sound fault_F_5a367821fa_ok

/-- missingArt in DS-179-2004-EF Art. 105: Cites Art. 216 of DS-179-2004-EF, which does not exist in DS-179-2004-EF -/
def ev_F_8b0b1944b2 : Evidence := Evidence.missingArt law_DS_179_2004_EF "216" "1. Cuando se reduce el capital dentro de los cuatro (4) ejercicios gravables siguientes al ejercicio en el cual se realiza la reorganización, excepto cuando dicha reducción se haya producido en " "aplicación de lo dispuesto en el numeral 4 del artículo 216 o en el artículo 220 de la Ley General de Sociedades." "" "1. Cuando se reduce el capital dentro de los cuatro (4) ejercicios gravables siguientes al ejercicio en el cual se realiza la reorganización, excepto cuando dicha reducción se haya producido en aplicación de lo dispuesto en el numeral 4 del artículo 216 o en el artículo 220 de la Ley General de Sociedades."
theorem fault_F_8b0b1944b2_ok : ev_F_8b0b1944b2.check = true := by decide +kernel
theorem fault_F_8b0b1944b2_holds : ev_F_8b0b1944b2.Holds := Evidence.check_sound fault_F_8b0b1944b2_ok

/-- missingArt in LEY-27446 Art. 7: Cites Art. 4 of LEY-27446, which does not exist in LEY-27446 -/
def ev_F_1a18f2dbdf : Evidence := Evidence.missingArt law_LEY_27446 "4" "b) Una propuesta de clasificación de " "conformidad con las categorías establecidas en el Artículo 4 de la presente Ley.\nc) Una propuesta de términos de referencia para el estudio" " de impacto ambiental correspondiente, si fuera el caso." "b) Una propuesta de clasificación de conformidad con las categorías establecidas en el Artículo 4 de la presente Ley.\nc) Una propuesta de términos de referencia para el estudio de impacto ambiental correspondiente, si fuera el caso."
theorem fault_F_1a18f2dbdf_ok : ev_F_1a18f2dbdf.check = true := by decide +kernel
theorem fault_F_1a18f2dbdf_holds : ev_F_1a18f2dbdf.Holds := Evidence.check_sound fault_F_1a18f2dbdf_ok

/-- repealedArt in DS-006-2026-JUS Art. 194: Cites Art. 713 of RM-010-93-JUS, which is repealed in SPIJ -/
def ev_F_861b171b2a : Evidence := Evidence.repealedArt law_RM_010_93_JUS 737 "713" "(Texto según el artículo 194 de la Ley Nº 27444 y, modificado por el artículo 1 del Decreto Legislativo Nº 1029 y " "la Ley Nº 29060. Cabe indicar que, el artículo 713 del Código Procesal Civil fue derogado por la Única Disposición Complementaria" " Derogatoria del Decreto Legislativo Nº 1069, Decreto Legislativo que mejora la administración de justicia en materia comercial, modificando normas procesales)" "(Texto según el artículo 194 de la Ley Nº 27444 y, modificado por el artículo 1 del Decreto Legislativo Nº 1029 y la Ley Nº 29060. Cabe indicar que, el artículo 713 del Código Procesal Civil fue derogado por la Única Disposición Complementaria Derogatoria del Decreto Legislativo Nº 1069, Decreto Legislativo que mejora la administración de justicia en materia comercial, modificando normas procesales)"
theorem fault_F_861b171b2a_ok : ev_F_861b171b2a.check = true := by decide +kernel
theorem fault_F_861b171b2a_holds : ev_F_861b171b2a.Holds := Evidence.check_sound fault_F_861b171b2a_ok

/-- repealedArt in LEY-27809 Art. 105: Cites Art. 34 of LEY-27809, which is repealed in SPIJ -/
def ev_F_316fea2c62 : Evidence := Evidence.repealedArt law_LEY_27809 43 "34" "105.1 Sólo tendrán derecho a participar en la Junta del Procedimiento Concursal Preventivo los acreedores que presenten sus solicitudes de reconocimiento de " "créditos en los términos establecidos en el Artículo 34.1. No procede el reconocimiento de créditos que se presenten fuera de dicho" " plazo." "105.1 Sólo tendrán derecho a participar en la Junta del Procedimiento Concursal Preventivo los acreedores que presenten sus solicitudes de reconocimiento de créditos en los términos establecidos en el Artículo 34.1. No procede el reconocimiento de créditos que se presenten fuera de dicho plazo."
theorem fault_F_316fea2c62_ok : ev_F_316fea2c62.check = true := by decide +kernel
theorem fault_F_316fea2c62_holds : ev_F_316fea2c62.Holds := Evidence.check_sound fault_F_316fea2c62_ok

/-- repealedLaw in DS-115-2025-PCM Art. 3: In-force article cites TUO anterior de la Ley Nº 27444 (D.S. Nº 004-2019-JUS, derogado) (repealed by DS-006-2026-JUS) -/
def ev_F_8c8f33f534 : Evidence := Evidence.repealedLaw law_DS_004_2019_JUS "a) Las entidades de la Administración Pública establecidas en el artículo I del Título Preliminar del Texto Único Ordenado de la Ley Nº 27444, Ley del Procedimiento " "Administrativo General, aprobado mediante Decreto Supremo Nº 004-2019-JUS, o norma que lo sustituya." "" "a) Las entidades de la Administración Pública establecidas en el artículo I del Título Preliminar del Texto Único Ordenado de la Ley Nº 27444, Ley del Procedimiento Administrativo General, aprobado mediante Decreto Supremo Nº 004-2019-JUS, o norma que lo sustituya."
theorem fault_F_8c8f33f534_ok : ev_F_8c8f33f534.check = true := by decide +kernel
theorem fault_F_8c8f33f534_holds : ev_F_8c8f33f534.Holds := Evidence.check_sound fault_F_8c8f33f534_ok

/-- unbalancedDelims in DS-003-97-TR Art. 30: Unbalanced parentheses in Art. 30 of DS-003-97-TR -/
def ev_F_978f00a214 : Evidence := Evidence.unbalancedDelims "d ) La inobservancia de medidas de higiene y seguridad que pueda afectar o poner en riesgo la vida y la salud del trabajador;"
theorem fault_F_978f00a214_ok : ev_F_978f00a214.check = true := by decide +kernel
theorem fault_F_978f00a214_holds : ev_F_978f00a214.Holds := Evidence.check_sound fault_F_978f00a214_ok

/-- unbalancedDelims in LEY-27287 Art. 247: Unbalanced parentheses in Art. 247 of LEY-27287 -/
def ev_F_ea1998a0cf : Evidence := Evidence.unbalancedDelims "h ) La declaración del valor patrimonial que hubiere declarado el Cargador, si en ello han convenido las partes;"
theorem fault_F_ea1998a0cf_ok : ev_F_ea1998a0cf.check = true := by decide +kernel
theorem fault_F_ea1998a0cf_holds : ev_F_ea1998a0cf.Holds := Evidence.check_sound fault_F_ea1998a0cf_ok

/-- unbalancedDelims in LEY-27785 Art. 9: Unbalanced parentheses in Art. 9 of LEY-27785 -/
def ev_F_c65e010f94 : Evidence := Evidence.unbalancedDelims "I) El carácter selectivo del control, entendido como el que ejerce el Sistema en las entidades, sus órganos y actividades críticas de los mismos, que denoten mayor riesgo de incurrir en actos contra la probidad administrativa."
theorem fault_F_c65e010f94_ok : ev_F_c65e010f94.check = true := by decide +kernel
theorem fault_F_c65e010f94_holds : ev_F_c65e010f94.Holds := Evidence.check_sound fault_F_c65e010f94_ok

/-- unbalancedDelims in LEY-27867 Art. 64: Unbalanced parentheses in Art. 64 of LEY-27867 -/
def ev_F_7159847ffd : Evidence := Evidence.unbalancedDelims "I) Promover la calidad, la productividad, el valor agregado, la imagen y la diferenciación de los productos artesanales de la región."
theorem fault_F_7159847ffd_ok : ev_F_7159847ffd.check = true := by decide +kernel
theorem fault_F_7159847ffd_holds : ev_F_7159847ffd.Holds := Evidence.check_sound fault_F_7159847ffd_ok

end PeLaw.Faults.F01
