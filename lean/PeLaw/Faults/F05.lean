import PeLaw.Kernel
import PeLaw.Data.D00
import PeLaw.Data.D01
import PeLaw.Data.D02
import PeLaw.Data.D03
import PeLaw.Data.D04
import PeLaw.Data.D06
import PeLaw.Data.D07

namespace PeLaw.Faults.F05
open PeLaw
open PeLaw.Data.D00
open PeLaw.Data.D01
open PeLaw.Data.D02
open PeLaw.Data.D03
open PeLaw.Data.D04
open PeLaw.Data.D06
open PeLaw.Data.D07

/-- duplicateArt in DL-635 Art. 195: Duplicate article designation '195' (2 occurrences) in DL-635 -/
def ev_F_d5cb97f3e3 : Evidence := Evidence.duplicateArt law_DL_635 "195"
theorem fault_F_d5cb97f3e3_ok : ev_F_d5cb97f3e3.check = true := by decide +kernel
theorem fault_F_d5cb97f3e3_holds : ev_F_d5cb97f3e3.Holds := Evidence.check_sound fault_F_d5cb97f3e3_ok

/-- duplicateArt in DL-635 Art. 220: Duplicate article designation '220' (3 occurrences) in DL-635 -/
def ev_F_bb90560ed3 : Evidence := Evidence.duplicateArt law_DL_635 "220"
theorem fault_F_bb90560ed3_ok : ev_F_bb90560ed3.check = true := by decide +kernel
theorem fault_F_bb90560ed3_holds : ev_F_bb90560ed3.Holds := Evidence.check_sound fault_F_bb90560ed3_ok

/-- duplicateArt in DL-635 Art. 296: Duplicate article designation '296' (3 occurrences) in DL-635 -/
def ev_F_9540dce6ed : Evidence := Evidence.duplicateArt law_DL_635 "296"
theorem fault_F_9540dce6ed_ok : ev_F_9540dce6ed.check = true := by decide +kernel
theorem fault_F_9540dce6ed_holds : ev_F_9540dce6ed.Holds := Evidence.check_sound fault_F_9540dce6ed_ok

/-- duplicateArt in DL-635 Art. 319: Duplicate article designation '319' (3 occurrences) in DL-635 -/
def ev_F_e668c60131 : Evidence := Evidence.duplicateArt law_DL_635 "319"
theorem fault_F_e668c60131_ok : ev_F_e668c60131.check = true := by decide +kernel
theorem fault_F_e668c60131_holds : ev_F_e668c60131.Holds := Evidence.check_sound fault_F_e668c60131_ok

/-- duplicateArt in DL-635 Art. UNICO: Duplicate article designation 'UNICO' (2 occurrences) in DL-635 -/
def ev_F_be3aa1009e : Evidence := Evidence.duplicateArt law_DL_635 "UNICO"
theorem fault_F_be3aa1009e_ok : ev_F_be3aa1009e.check = true := by decide +kernel
theorem fault_F_be3aa1009e_holds : ev_F_be3aa1009e.Holds := Evidence.check_sound fault_F_be3aa1009e_ok

/-- duplicateArt in DS-179-2004-EF Art. 3: Duplicate article designation '3' (2 occurrences) in DS-179-2004-EF -/
def ev_F_b08a9434fe : Evidence := Evidence.duplicateArt law_DS_179_2004_EF "3"
theorem fault_F_b08a9434fe_ok : ev_F_b08a9434fe.check = true := by decide +kernel
theorem fault_F_b08a9434fe_holds : ev_F_b08a9434fe.Holds := Evidence.check_sound fault_F_b08a9434fe_ok

/-- skippedArt in DL-635 Art. 264: Skipped article number 265 between Art. 264 and Art. 266 in DL-635 -/
def ev_F_853f0ecfbf : Evidence := Evidence.skippedArt law_DL_635 312 313 "264" "266" "265"
theorem fault_F_853f0ecfbf_ok : ev_F_853f0ecfbf.check = true := by decide +kernel
theorem fault_F_853f0ecfbf_holds : ev_F_853f0ecfbf.Holds := Evidence.check_sound fault_F_853f0ecfbf_ok

/-- skippedArt in LEY-26702 Art. 114: Skipped article number 115 between Art. 114 and Art. 116 in LEY-26702 -/
def ev_F_f9d2366178 : Evidence := Evidence.skippedArt law_LEY_26702 115 117 "114" "116" "115"
theorem fault_F_f9d2366178_ok : ev_F_f9d2366178.check = true := by decide +kernel
theorem fault_F_f9d2366178_holds : ev_F_f9d2366178.Holds := Evidence.check_sound fault_F_f9d2366178_ok

/-- skippedArt in LEY-27446 Art. 3: Skipped article number 4 between Art. 3 and Art. 5 in LEY-27446 -/
def ev_F_b26cb65842 : Evidence := Evidence.skippedArt law_LEY_27446 2 3 "3" "5" "4"
theorem fault_F_b26cb65842_ok : ev_F_b26cb65842.check = true := by decide +kernel
theorem fault_F_b26cb65842_holds : ev_F_b26cb65842.Holds := Evidence.check_sound fault_F_b26cb65842_ok

/-- staleAgency in DS-021-2019-JUS Art. 29: Obsolete institution 'OSCE' cited in live Art. 29 of DS-021-2019-JUS. Reemplazado por el OECE bajo la Ley N.° 32069 (vigente desde 2025) -/
def ev_F_634d8cca9a : Evidence := Evidence.staleAgency "Supervisor de las Contrataciones del Estado (" "OSCE" ")" "Supervisor de las Contrataciones del Estado (OSCE)" "Artículo 29.- Información que debe publicar el Organismo " "" "Artículo 29.- Información que debe publicar el Organismo Supervisor de las Contrataciones del Estado (OSCE)"
theorem fault_F_634d8cca9a_ok : ev_F_634d8cca9a.check = true := by decide +kernel
theorem fault_F_634d8cca9a_holds : ev_F_634d8cca9a.Holds := Evidence.check_sound fault_F_634d8cca9a_ok

/-- staleAgency in LEY-26497 Art. 12: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 12 of LEY-26497. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_63f468a43b : Evidence := Evidence.staleAgency "ivil sólo puede ser removido por acuerdo del " "Consejo Nacional de la Magistratura" " y en virtud de la comisión de actos que, a s" "ivil sólo puede ser removido por acuerdo del Consejo Nacional de la Magistratura y en virtud de la comisión de actos que, a s" "Artículo 12.- El Jefe del Registro Nacional de Identificación y Estado C" "u juicio constituyan falta grave. Se considera falta grave a título enunciativo más no limitativo, la comisión de actos que comprometan la dignidad del cargo o la desmerezcan en el concepto público." "Artículo 12.- El Jefe del Registro Nacional de Identificación y Estado Civil sólo puede ser removido por acuerdo del Consejo Nacional de la Magistratura y en virtud de la comisión de actos que, a su juicio constituyan falta grave. Se considera falta grave a título enunciativo más no limitativo, la comisión de actos que comprometan la dignidad del cargo o la desmerezcan en el concepto público."
theorem fault_F_63f468a43b_ok : ev_F_63f468a43b.check = true := by decide +kernel
theorem fault_F_63f468a43b_holds : ev_F_63f468a43b.Holds := Evidence.check_sound fault_F_63f468a43b_ok

/-- staleAgency in LEY-26859 Art. 113: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 113 of LEY-26859. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_d992f68230 : Evidence := Evidence.staleAgency "os miembros del Tribunal Constitucional, del " "Consejo Nacional de la Magistratura" ", del Poder Judicial, del Ministerio Público," "os miembros del Tribunal Constitucional, del Consejo Nacional de la Magistratura, del Poder Judicial, del Ministerio Público," "b) L" " de los organismos integrantes del Sistema Electoral y el Defensor del Pueblo;" "b) Los miembros del Tribunal Constitucional, del Consejo Nacional de la Magistratura, del Poder Judicial, del Ministerio Público, de los organismos integrantes del Sistema Electoral y el Defensor del Pueblo;"
theorem fault_F_d992f68230_ok : ev_F_d992f68230.check = true := by decide +kernel
theorem fault_F_d992f68230_holds : ev_F_d992f68230.Holds := Evidence.check_sound fault_F_d992f68230_ok

/-- staleAgency in LEY-27287 Art. 260: Obsolete institution 'CONASEV' cited in live Art. 260 of LEY-27287. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_1af6b3a1ee : Evidence := Evidence.staleAgency "egistro Público del Mercado de Valores de la " "CONASEV" ", se observará en cuanto a las condiciones pa" "egistro Público del Mercado de Valores de la CONASEV, se observará en cuanto a las condiciones pa" "Para los Certificados de Suscripción Preferente emitidos por sociedades cuyas Acciones u Obligaciones convertibles se encuentren inscritos en el R" "ra su emisión y negociación prefentemente la Ley del Mercado de Valores; mientras que para los Certificados de Suscripción Preferente emitidos por sociedades no inscritas en el mencionado Registro, se observará preferentemente para esos fines la Ley General de Sociedades." "Para los Certificados de Suscripción Preferente emitidos por sociedades cuyas Acciones u Obligaciones convertibles se encuentren inscritos en el Registro Público del Mercado de Valores de la CONASEV, se observará en cuanto a las condiciones para su emisión y negociación prefentemente la Ley del Mercado de Valores; mientras que para los Certificados de Suscripción Preferente emitidos por sociedades no inscritas en el mencionado Registro, se observará preferentemente para esos fines la Ley General de Sociedades."
theorem fault_F_1af6b3a1ee_ok : ev_F_1af6b3a1ee.check = true := by decide +kernel
theorem fault_F_1af6b3a1ee_holds : ev_F_1af6b3a1ee.Holds := Evidence.check_sound fault_F_1af6b3a1ee_ok

/-- staleAgency in LEY-27337 Art. 154: Obsolete institution 'PROMUDEH' cited in live Art. 154 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_844abd2dea : Evidence := Evidence.staleAgency "La Policía Nacional coordina con " "PROMUDEH" " y con las instituciones de bienestar familia" "La Policía Nacional coordina con PROMUDEH y con las instituciones de bienestar familia" "" "r debidamente autorizadas por éste, la capacitación del personal que desempeñará las funciones propias de la Policía especializada." "La Policía Nacional coordina con PROMUDEH y con las instituciones de bienestar familiar debidamente autorizadas por éste, la capacitación del personal que desempeñará las funciones propias de la Policía especializada."
theorem fault_F_844abd2dea_ok : ev_F_844abd2dea.check = true := by decide +kernel
theorem fault_F_844abd2dea_holds : ev_F_844abd2dea.Holds := Evidence.check_sound fault_F_844abd2dea_ok

/-- staleAgency in LEY-27337 Art. 34: Obsolete institution 'PROMUDEH' cited in live Art. 34 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_aad5b7c305 : Evidence := Evidence.staleAgency "ncia con la política nacional dictada por el " "PROMUDEH" "." "ncia con la política nacional dictada por el PROMUDEH." "Los planes, programas y acciones se desarrollarán teniendo en cuenta la situación social y cultural del niño y del adolescente, en concorda" "" "Los planes, programas y acciones se desarrollarán teniendo en cuenta la situación social y cultural del niño y del adolescente, en concordancia con la política nacional dictada por el PROMUDEH."
theorem fault_F_aad5b7c305_ok : ev_F_aad5b7c305.check = true := by decide +kernel
theorem fault_F_aad5b7c305_holds : ev_F_aad5b7c305.Holds := Evidence.check_sound fault_F_aad5b7c305_ok

/-- staleAgency in LEY-27337 Art. 58: Obsolete institution 'PROMUDEH' cited in live Art. 58 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_31cf992a68 : Evidence := Evidence.staleAgency "El " "PROMUDEH" ", en coordinación con el Sector Trabajo y con" "El PROMUDEH, en coordinación con el Sector Trabajo y con" "" "sulta con los gremios laborales y empresariales, establecerá periódicamente una relación de trabajos y actividades peligrosas o nocivas para la salud física o moral de los adolescentes en las que no deberá ocupárseles." "El PROMUDEH, en coordinación con el Sector Trabajo y consulta con los gremios laborales y empresariales, establecerá periódicamente una relación de trabajos y actividades peligrosas o nocivas para la salud física o moral de los adolescentes en las que no deberá ocupárseles."
theorem fault_F_31cf992a68_ok : ev_F_31cf992a68.check = true := by decide +kernel
theorem fault_F_31cf992a68_holds : ev_F_31cf992a68.Holds := Evidence.check_sound fault_F_31cf992a68_ok

/-- staleAgency in LEY-28611 Art. 33: Obsolete institution 'CONAM' cited in live Art. 33 of LEY-28611. Absorbido por el Ministerio del Ambiente - MINAM (D.L. N.° 1013, 2008) -/
def ev_F_d84c4c0a5d : Evidence := Evidence.staleAgency "D. CONSEJO DIRECTIVO N° 004-2007-" "CONAM" "-CD (Aprueban propuesta de Límites Máximos Pe" "D. CONSEJO DIRECTIVO N° 004-2007-CONAM-CD (Aprueban propuesta de Límites Máximos Pe" "" "rmisibles (LMP) de Emisiones Gaseosas y Partículas del Subsector Electricidad)" "D. CONSEJO DIRECTIVO N° 004-2007-CONAM-CD (Aprueban propuesta de Límites Máximos Permisibles (LMP) de Emisiones Gaseosas y Partículas del Subsector Electricidad)"
theorem fault_F_d84c4c0a5d_ok : ev_F_d84c4c0a5d.check = true := by decide +kernel
theorem fault_F_d84c4c0a5d_holds : ev_F_d84c4c0a5d.Holds := Evidence.check_sound fault_F_d84c4c0a5d_ok

/-- missingArt in DL-635 Art. 319: Cites Art. 313 of DL-635, which does not exist in DL-635 -/
def ev_F_ca0d579076 : Evidence := Evidence.missingArt law_DL_635 "313" "6.- Privativa de libertad no menor de veinte años, si como efecto de " "la comisión de los hechos contenidos en el artículo 313 se producen lesiones graves o muerte, siempre que el agente haya podido preveer" " estos resultados." "6.- Privativa de libertad no menor de veinte años, si como efecto de la comisión de los hechos contenidos en el artículo 313 se producen lesiones graves o muerte, siempre que el agente haya podido preveer estos resultados."
theorem fault_F_ca0d579076_ok : ev_F_ca0d579076.check = true := by decide +kernel
theorem fault_F_ca0d579076_holds : ev_F_ca0d579076.Holds := Evidence.check_sound fault_F_ca0d579076_ok

/-- missingArt in DL-957 Art. 471: Cites Art. 108-B of DL-957, which does not exist in DL-957 -/
def ev_F_2776b8be83 : Evidence := Evidence.missingArt law_DL_957 "108-B" "La reducción de la pena por terminación anticipada no procede cuando al imputado se le atribuya la comisión del delito en condición de integrante de una organización criminal, esté vinculado o actúe por " "encargo de ella, o por el delito previsto en el artículo 108-B o por cualquiera de los delitos comprendidos en el Capítulo I: artículos 153," " 153-A, 153-B, 153-C, 153-D, 153-E, 153-F, 153-G, 153-H, 153-I, 153-J y Capítulos IX, X y XI del Título IV del Libro Segundo del Código Penal” ." "La reducción de la pena por terminación anticipada no procede cuando al imputado se le atribuya la comisión del delito en condición de integrante de una organización criminal, esté vinculado o actúe por encargo de ella, o por el delito previsto en el artículo 108-B o por cualquiera de los delitos comprendidos en el Capítulo I: artículos 153, 153-A, 153-B, 153-C, 153-D, 153-E, 153-F, 153-G, 153-H, 153-I, 153-J y Capítulos IX, X y XI del Título IV del Libro Segundo del Código Penal” ."
theorem fault_F_2776b8be83_ok : ev_F_2776b8be83.check = true := by decide +kernel
theorem fault_F_2776b8be83_holds : ev_F_2776b8be83.Holds := Evidence.check_sound fault_F_2776b8be83_ok

/-- missingArt in LEY-26859 Art. 384: Cites Art. 354 of DL-635, which does not exist in DL-635 -/
def ev_F_cbd446a434 : Evidence := Evidence.missingArt law_DL_635 "354" "d) Aquél que impida o perturbe una reunión en recinto privado o la que se realice en lugar de uso público, " "convocada con fines electorales conforme al Artículo 354 del Código Penal.\nSi el culpable fuese funcionario o empleado público, además" " de la pena indicada sufre pena accesoria de inhabilitación por igual tiempo al de la condena, de conformidad con los incisos 1), 2), 3), 4) y 8) del Artículo 36 del Código Penal." "d) Aquél que impida o perturbe una reunión en recinto privado o la que se realice en lugar de uso público, convocada con fines electorales conforme al Artículo 354 del Código Penal.\nSi el culpable fuese funcionario o empleado público, además de la pena indicada sufre pena accesoria de inhabilitación por igual tiempo al de la condena, de conformidad con los incisos 1), 2), 3), 4) y 8) del Artículo 36 del Código Penal."
theorem fault_F_cbd446a434_ok : ev_F_cbd446a434.check = true := by decide +kernel
theorem fault_F_cbd446a434_holds : ev_F_cbd446a434.Holds := Evidence.check_sound fault_F_cbd446a434_ok

/-- missingArt in LEY-32069 Art. 93: Cites Art. 252 of DS-006-2026-JUS, which does not exist in DS-006-2026-JUS -/
def ev_F_0af0932979 : Evidence := Evidence.missingArt law_DS_006_2026_JUS "252" "93.1. Las infracciones establecidas en la presente ley prescriben, para efectos de las sanciones, a los cuatro años de cometida de acuerdo con la clasificación de tipos infractores, " "en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento Administrativo" " General, aprobado mediante Decreto Supremo 004-2019-JUS." "93.1. Las infracciones establecidas en la presente ley prescriben, para efectos de las sanciones, a los cuatro años de cometida de acuerdo con la clasificación de tipos infractores, en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento Administrativo General, aprobado mediante Decreto Supremo 004-2019-JUS."
theorem fault_F_0af0932979_ok : ev_F_0af0932979.check = true := by decide +kernel
theorem fault_F_0af0932979_holds : ev_F_0af0932979.Holds := Evidence.check_sound fault_F_0af0932979_ok

/-- repealedArt in LEY-26702 Art. 333: Cites Art. 332 of LEY-26702, which is repealed in SPIJ -/
def ev_F_00b09383d7 : Evidence := Evidence.repealedArt law_LEY_26702 335 "332" "Artículo " "333.- EXCEPCION A LOS PLAZOS INDICADOS EN EL ARTICULO 332.\nNo están incluidos en los plazos referidos en el artículo anterior, aquellos" " casos regulados por leyes específicas nacionales o convenios internacionales, los que así se estipule en la respectiva póliza tales como las indemnizaciones por siniestros ocasionados exclusivamente por robo o hurto de automóviles, aquellos donde se haya iniciado un proceso arbitral, y aquellos donde se haya iniciado un proceso judicial en que no sea parte la compañía de seguros." "Artículo 333.- EXCEPCION A LOS PLAZOS INDICADOS EN EL ARTICULO 332.\nNo están incluidos en los plazos referidos en el artículo anterior, aquellos casos regulados por leyes específicas nacionales o convenios internacionales, los que así se estipule en la respectiva póliza tales como las indemnizaciones por siniestros ocasionados exclusivamente por robo o hurto de automóviles, aquellos donde se haya iniciado un proceso arbitral, y aquellos donde se haya iniciado un proceso judicial en que no sea parte la compañía de seguros."
theorem fault_F_00b09383d7_ok : ev_F_00b09383d7.check = true := by decide +kernel
theorem fault_F_00b09383d7_holds : ev_F_00b09383d7.Holds := Evidence.check_sound fault_F_00b09383d7_ok

/-- repealedArt in RM-010-93-JUS Art. 491: Cites Art. 471 of RM-010-93-JUS, which is repealed in SPIJ -/
def ev_F_520f075c25 : Evidence := Evidence.repealedArt law_RM_010_93_JUS 482 "471" "9. Veinte días para la realización de la audiencia de " "pruebas, conforme al segundo párrafo del Artículo 471.\n10. Cinco días para la realización de las audiencias especial y complementaria," " de ser el caso." "9. Veinte días para la realización de la audiencia de pruebas, conforme al segundo párrafo del Artículo 471.\n10. Cinco días para la realización de las audiencias especial y complementaria, de ser el caso."
theorem fault_F_520f075c25_ok : ev_F_520f075c25.check = true := by decide +kernel
theorem fault_F_520f075c25_holds : ev_F_520f075c25.Holds := Evidence.check_sound fault_F_520f075c25_ok

/-- unbalancedDelims in DL-957 Art. 511: Unbalanced parentheses in Art. 511 of DL-957 -/
def ev_F_f9bca835f9 : Evidence := Evidence.unbalancedDelims "I) Diligencias en el exterior; y,"
theorem fault_F_f9bca835f9_ok : ev_F_f9bca835f9.check = true := by decide +kernel
theorem fault_F_f9bca835f9_holds : ev_F_f9bca835f9.Holds := Evidence.check_sound fault_F_f9bca835f9_ok

/-- unbalancedDelims in DS-179-2004-EF Art. 37: Unbalanced parentheses in Art. 37 of DS-179-2004-EF -/
def ev_F_8b98e105ef : Evidence := Evidence.unbalancedDelims "(72) Para efecto de determinar que los gastos sean necesarios para producir y mantener la fuente, éstos deberán ser normales para la actividad que genera la renta gravada, así como cumplir con criterios tales como razonabilidad en relación con los ingresos del contribuyente, generalidad para los gastos a que se refieren los incisos I) y II) de este artículo; entre otros.(1)(2)"
theorem fault_F_8b98e105ef_ok : ev_F_8b98e105ef.check = true := by decide +kernel
theorem fault_F_8b98e105ef_holds : ev_F_8b98e105ef.Holds := Evidence.check_sound fault_F_8b98e105ef_ok

/-- unbalancedDelims in LEY-27785 Art. 32: Unbalanced parentheses in Art. 32 of LEY-27785 -/
def ev_F_85bcb16bb6 : Evidence := Evidence.unbalancedDelims "I) Emitir Resoluciones de Contraloría, que constituyen precedente de observancia obligatoria y de cumplimiento inexcusable."
theorem fault_F_85bcb16bb6_ok : ev_F_85bcb16bb6.check = true := by decide +kernel
theorem fault_F_85bcb16bb6_holds : ev_F_85bcb16bb6.Holds := Evidence.check_sound fault_F_85bcb16bb6_ok

/-- unbalancedDelims in LEY-27867 Art. 51: Unbalanced parentheses in Art. 51 of LEY-27867 -/
def ev_F_322225852e : Evidence := Evidence.unbalancedDelims "I) Fomentar sistemas de protección de biodiversidad y germoplasma."
theorem fault_F_322225852e_ok : ev_F_322225852e.check = true := by decide +kernel
theorem fault_F_322225852e_holds : ev_F_322225852e.Holds := Evidence.check_sound fault_F_322225852e_ok

end PeLaw.Faults.F05
