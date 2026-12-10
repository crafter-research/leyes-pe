import PeLaw.Kernel
import PeLaw.Data.D00
import PeLaw.Data.D01
import PeLaw.Data.D02
import PeLaw.Data.D03
import PeLaw.Data.D04
import PeLaw.Data.D06
import PeLaw.Data.D07

namespace PeLaw.Faults.F03
open PeLaw
open PeLaw.Data.D00
open PeLaw.Data.D01
open PeLaw.Data.D02
open PeLaw.Data.D03
open PeLaw.Data.D04
open PeLaw.Data.D06
open PeLaw.Data.D07

/-- duplicateArt in DL-635 Art. 173: Duplicate article designation '173' (3 occurrences) in DL-635 -/
def ev_F_18308d9dc3 : Evidence := Evidence.duplicateArt law_DL_635 "173"
theorem fault_F_18308d9dc3_ok : ev_F_18308d9dc3.check = true := by decide +kernel
theorem fault_F_18308d9dc3_holds : ev_F_18308d9dc3.Holds := Evidence.check_sound fault_F_18308d9dc3_ok

/-- duplicateArt in DL-635 Art. 215: Duplicate article designation '215' (2 occurrences) in DL-635 -/
def ev_F_399db7ea77 : Evidence := Evidence.duplicateArt law_DL_635 "215"
theorem fault_F_399db7ea77_ok : ev_F_399db7ea77.check = true := by decide +kernel
theorem fault_F_399db7ea77_holds : ev_F_399db7ea77.Holds := Evidence.check_sound fault_F_399db7ea77_ok

/-- duplicateArt in DL-635 Art. 234: Duplicate article designation '234' (3 occurrences) in DL-635 -/
def ev_F_3791a08637 : Evidence := Evidence.duplicateArt law_DL_635 "234"
theorem fault_F_3791a08637_ok : ev_F_3791a08637.check = true := by decide +kernel
theorem fault_F_3791a08637_holds : ev_F_3791a08637.Holds := Evidence.check_sound fault_F_3791a08637_ok

/-- duplicateArt in DL-635 Art. 312: Duplicate article designation '312' (3 occurrences) in DL-635 -/
def ev_F_6a12a359de : Evidence := Evidence.duplicateArt law_DL_635 "312"
theorem fault_F_6a12a359de_ok : ev_F_6a12a359de.check = true := by decide +kernel
theorem fault_F_6a12a359de_holds : ev_F_6a12a359de.Holds := Evidence.check_sound fault_F_6a12a359de_ok

/-- duplicateArt in DL-635 Art. 69: Duplicate article designation '69' (2 occurrences) in DL-635 -/
def ev_F_5a86d2c6d7 : Evidence := Evidence.duplicateArt law_DL_635 "69"
theorem fault_F_5a86d2c6d7_ok : ev_F_5a86d2c6d7.check = true := by decide +kernel
theorem fault_F_5a86d2c6d7_holds : ev_F_5a86d2c6d7.Holds := Evidence.check_sound fault_F_5a86d2c6d7_ok

/-- duplicateArt in DS-179-2004-EF Art. 1: Duplicate article designation '1' (2 occurrences) in DS-179-2004-EF -/
def ev_F_f2f175e6bd : Evidence := Evidence.duplicateArt law_DS_179_2004_EF "1"
theorem fault_F_f2f175e6bd_ok : ev_F_f2f175e6bd.check = true := by decide +kernel
theorem fault_F_f2f175e6bd_holds : ev_F_f2f175e6bd.Holds := Evidence.check_sound fault_F_f2f175e6bd_ok

/-- skippedArt in DL-635 Art. 152: Skipped article number 153 between Art. 152 and Art. 154 in DL-635 -/
def ev_F_e9649ec6ac : Evidence := Evidence.skippedArt law_DL_635 205 206 "152" "154" "153"
theorem fault_F_e9649ec6ac_ok : ev_F_e9649ec6ac.check = true := by decide +kernel
theorem fault_F_e9649ec6ac_holds : ev_F_e9649ec6ac.Holds := Evidence.check_sound fault_F_e9649ec6ac_ok

/-- skippedArt in DS-179-2004-EF Art. 76: Skipped article number 77 between Art. 76 and Art. 78 in DS-179-2004-EF -/
def ev_F_7b05662191 : Evidence := Evidence.skippedArt law_DS_179_2004_EF 92 95 "76" "78" "77"
theorem fault_F_7b05662191_ok : ev_F_7b05662191.check = true := by decide +kernel
theorem fault_F_7b05662191_holds : ev_F_7b05662191.Holds := Evidence.check_sound fault_F_7b05662191_ok

/-- skippedArt in LEY-26702 Art. 369: Skipped article number 370 between Art. 369 and Art. 371 in LEY-26702 -/
def ev_F_1906b01b56 : Evidence := Evidence.skippedArt law_LEY_26702 372 373 "369" "371" "370"
theorem fault_F_1906b01b56_ok : ev_F_1906b01b56.check = true := by decide +kernel
theorem fault_F_1906b01b56_holds : ev_F_1906b01b56.Holds := Evidence.check_sound fault_F_1906b01b56_ok

/-- staleAgency in DL-1440 Art. 3: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 3 of DL-1440. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_0399a926c8 : Evidence := Evidence.staleAgency "o Nacional de Identificación y Estado Civil, " "Consejo Nacional de la Magistratura" ", Defensoría del Pueblo, Tribunal Constitucio" "o Nacional de Identificación y Estado Civil, Consejo Nacional de la Magistratura, Defensoría del Pueblo, Tribunal Constitucio" "2. Ministerio Público, Jurado Nacional de Elecciones, Oficina Nacional de Procesos Electorales, Registr" "nal y Contraloría General de la República." "2. Ministerio Público, Jurado Nacional de Elecciones, Oficina Nacional de Procesos Electorales, Registro Nacional de Identificación y Estado Civil, Consejo Nacional de la Magistratura, Defensoría del Pueblo, Tribunal Constitucional y Contraloría General de la República."
theorem fault_F_0399a926c8_ok : ev_F_0399a926c8.check = true := by decide +kernel
theorem fault_F_0399a926c8_holds : ev_F_0399a926c8.Holds := Evidence.check_sound fault_F_0399a926c8_ok

/-- staleAgency in LEY-26487 Art. 8: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 8 of LEY-26487. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_99fd4edb9b : Evidence := Evidence.staleAgency " de Procesos Electorales. Es nombrado por el " "Consejo Nacional de la Magistratura" " por un período renovable de cuatro (4) años " " de Procesos Electorales. Es nombrado por el Consejo Nacional de la Magistratura por un período renovable de cuatro (4) años " "Artículo 8.- El Jefe es la autoridad máxima de la Oficina Nacional" "y mediante concurso público. Está afecto a las mismas incompatibilidades previstas por los integrantes del Pleno del Jurado Nacional de Elecciones." "Artículo 8.- El Jefe es la autoridad máxima de la Oficina Nacional de Procesos Electorales. Es nombrado por el Consejo Nacional de la Magistratura por un período renovable de cuatro (4) años y mediante concurso público. Está afecto a las mismas incompatibilidades previstas por los integrantes del Pleno del Jurado Nacional de Elecciones."
theorem fault_F_99fd4edb9b_ok : ev_F_99fd4edb9b.check = true := by decide +kernel
theorem fault_F_99fd4edb9b_holds : ev_F_99fd4edb9b.Holds := Evidence.check_sound fault_F_99fd4edb9b_ok

/-- staleAgency in LEY-26702 Art. 54: Obsolete institution 'CONASEV' cited in live Art. 54 of LEY-26702. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_7fe1be2335 : Evidence := Evidence.staleAgency "El Presidente de la " "CONASEV" ", el Superintendente, los trabajadores de amb" "El Presidente de la CONASEV, el Superintendente, los trabajadores de amb" "" "as instituciones, así como sus cónyuges, no pueden ser titulares de acciones de empresa alguna en los sistemas financiero o de seguros." "El Presidente de la CONASEV, el Superintendente, los trabajadores de ambas instituciones, así como sus cónyuges, no pueden ser titulares de acciones de empresa alguna en los sistemas financiero o de seguros."
theorem fault_F_7fe1be2335_ok : ev_F_7fe1be2335.check = true := by decide +kernel
theorem fault_F_7fe1be2335_holds : ev_F_7fe1be2335.Holds := Evidence.check_sound fault_F_7fe1be2335_ok

/-- staleAgency in LEY-26887 Art. 262-I: Obsolete institution 'CONASEV' cited in live Art. 262-I of LEY-26887. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_023abef32b : Evidence := Evidence.staleAgency " como en el Portal del Mercado de Valores de " "CONASEV" "." " como en el Portal del Mercado de Valores de CONASEV." "Dicha difusión deberá ser efectuada anualmente y durante el segundo trimestre de cada año en la página web de la sociedad y del fiduciario, así" "" "Dicha difusión deberá ser efectuada anualmente y durante el segundo trimestre de cada año en la página web de la sociedad y del fiduciario, así como en el Portal del Mercado de Valores de CONASEV."
theorem fault_F_023abef32b_ok : ev_F_023abef32b.check = true := by decide +kernel
theorem fault_F_023abef32b_holds : ev_F_023abef32b.Holds := Evidence.check_sound fault_F_023abef32b_ok

/-- staleAgency in LEY-27287 Art. 279: Obsolete institution 'CONASEV' cited in live Art. 279 of LEY-27287. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_e2107811df : Evidence := Evidence.staleAgency "2. " "CONASEV" ": Comisión Nacional Supervisora de Empresas y" "2. CONASEV: Comisión Nacional Supervisora de Empresas y" "" " Valores." "2. CONASEV: Comisión Nacional Supervisora de Empresas y Valores."
theorem fault_F_e2107811df_ok : ev_F_e2107811df.check = true := by decide +kernel
theorem fault_F_e2107811df_holds : ev_F_e2107811df.Holds := Evidence.check_sound fault_F_e2107811df_ok

/-- staleAgency in LEY-27337 Art. 31: Obsolete institution 'PROMUDEH' cited in live Art. 31 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_9ac60404cc : Evidence := Evidence.staleAgency "ue desarrollan las instancias ejecutivas. El " "PROMUDEH" " coordinará con dichas entidades técnicas reg" "ue desarrollan las instancias ejecutivas. El PROMUDEH coordinará con dichas entidades técnicas reg" "Los gobiernos regionales y locales establecerán, dentro de sus respectivas jurisdicciones, entidades técnicas semejantes al Ente Rector del sistema, las que tendrán a su cargo la normatividad, los registros, la supervisión y la evaluación de las acciones q" "ionales y locales el cumplimiento de sus funciones." "Los gobiernos regionales y locales establecerán, dentro de sus respectivas jurisdicciones, entidades técnicas semejantes al Ente Rector del sistema, las que tendrán a su cargo la normatividad, los registros, la supervisión y la evaluación de las acciones que desarrollan las instancias ejecutivas. El PROMUDEH coordinará con dichas entidades técnicas regionales y locales el cumplimiento de sus funciones."
theorem fault_F_9ac60404cc_ok : ev_F_9ac60404cc.check = true := by decide +kernel
theorem fault_F_9ac60404cc_holds : ev_F_9ac60404cc.Holds := Evidence.check_sound fault_F_9ac60404cc_ok

/-- staleAgency in LEY-27337 Art. 39: Obsolete institution 'PROMUDEH' cited in live Art. 39 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_0465460c28 : Evidence := Evidence.staleAgency "s nacionales de asistencia especializada. El " "PROMUDEH" " convocará para la ejecución de estos program" "s nacionales de asistencia especializada. El PROMUDEH convocará para la ejecución de estos program" "El niño y el adolescente víctimas de la violencia armada y/o desplazados de su lugar de origen serán atendidos mediante programa" "as a organismos públicos y privados, tanto nacionales como internacionales, competentes en la materia." "El niño y el adolescente víctimas de la violencia armada y/o desplazados de su lugar de origen serán atendidos mediante programas nacionales de asistencia especializada. El PROMUDEH convocará para la ejecución de estos programas a organismos públicos y privados, tanto nacionales como internacionales, competentes en la materia."
theorem fault_F_0465460c28_ok : ev_F_0465460c28.check = true := by decide +kernel
theorem fault_F_0465460c28_holds : ev_F_0465460c28.Holds := Evidence.check_sound fault_F_0465460c28_ok

/-- staleAgency in LEY-28611 Art. 28: Obsolete institution 'CONAM' cited in live Art. 28 of LEY-28611. Absorbido por el Ministerio del Ambiente - MINAM (D.L. N.° 1013, 2008) -/
def ev_F_66b8dc3fe3 : Evidence := Evidence.staleAgency "nado por causas naturales o tecnológicas, el " "CONAM" ", en coordinación con el Instituto Nacional d" "nado por causas naturales o tecnológicas, el CONAM, en coordinación con el Instituto Nacional d" "En caso de ocurrencia de algún daño ambiental súbito y significativo ocasio" "e Defensa Civil y el Ministerio de Salud u otras entidades con competencia ambiental, debe declarar la Emergencia Ambiental y establecer planes especiales en el marco de esta Declaratoria. Por ley y su reglamento se regula el procedimiento y la declaratoria de dicha Emergencia." "En caso de ocurrencia de algún daño ambiental súbito y significativo ocasionado por causas naturales o tecnológicas, el CONAM, en coordinación con el Instituto Nacional de Defensa Civil y el Ministerio de Salud u otras entidades con competencia ambiental, debe declarar la Emergencia Ambiental y establecer planes especiales en el marco de esta Declaratoria. Por ley y su reglamento se regula el procedimiento y la declaratoria de dicha Emergencia."
theorem fault_F_66b8dc3fe3_ok : ev_F_66b8dc3fe3.check = true := by decide +kernel
theorem fault_F_66b8dc3fe3_holds : ev_F_66b8dc3fe3.Holds := Evidence.check_sound fault_F_66b8dc3fe3_ok

/-- missingArt in DL-635 Art. 203: Cites Art. 204 of DL-635, which does not exist in DL-635 -/
def ev_F_19023d87c4 : Evidence := Evidence.missingArt law_DL_635 "204" "" "Artículo 204, inc 4:\nDICE:\n4. Se trata de bienes del Estado o destinados a servicios públicos" " o de comunidades campesinas nativas." "Artículo 204, inc 4:\nDICE:\n4. Se trata de bienes del Estado o destinados a servicios públicos o de comunidades campesinas nativas."
theorem fault_F_19023d87c4_ok : ev_F_19023d87c4.check = true := by decide +kernel
theorem fault_F_19023d87c4_holds : ev_F_19023d87c4.Holds := Evidence.check_sound fault_F_19023d87c4_ok

/-- missingArt in DL-957 Art. 161: Cites Art. 108-B of DL-957, which does not exist in DL-957 -/
def ev_F_4346ac256f : Evidence := Evidence.missingArt law_DL_957 "108-B" "Este beneficio también es " "inaplicable en los casos del delito previsto en el artículo 108-B o por cualquiera de los delitos comprendidos en el Capítulo I: artículos 153," " 153-A, 153-B, 153-C, 153-D, 153-E, 153-F, 153-G, 153-H, 153-I, 153-J y Capítulos IX, X y XI del Título IV del Libro Segundo del Código Penal”." "Este beneficio también es inaplicable en los casos del delito previsto en el artículo 108-B o por cualquiera de los delitos comprendidos en el Capítulo I: artículos 153, 153-A, 153-B, 153-C, 153-D, 153-E, 153-F, 153-G, 153-H, 153-I, 153-J y Capítulos IX, X y XI del Título IV del Libro Segundo del Código Penal”."
theorem fault_F_4346ac256f_ok : ev_F_4346ac256f.check = true := by decide +kernel
theorem fault_F_4346ac256f_holds : ev_F_4346ac256f.Holds := Evidence.check_sound fault_F_4346ac256f_ok

/-- missingArt in LEY-26702 Art. 358: Cites Art. 214 of DL-635, which does not exist in DL-635 -/
def ev_F_d4d36fd4b7 : Evidence := Evidence.missingArt law_DL_635 "214" "Orgánica de la Superintendencia de Banca y Seguros; y cobren a los usuarios tasas de interés activas superiores a las tasas máximas fijadas por el Banco Central " "de Reserva del Perú, en aplicación del artículo 214 del Código Penal, aprobado por Decreto Legislativo 635” ." "" "Orgánica de la Superintendencia de Banca y Seguros; y cobren a los usuarios tasas de interés activas superiores a las tasas máximas fijadas por el Banco Central de Reserva del Perú, en aplicación del artículo 214 del Código Penal, aprobado por Decreto Legislativo 635” ."
theorem fault_F_d4d36fd4b7_ok : ev_F_d4d36fd4b7.check = true := by decide +kernel
theorem fault_F_d4d36fd4b7_holds : ev_F_d4d36fd4b7.Holds := Evidence.check_sound fault_F_d4d36fd4b7_ok

/-- missingArt in LEY-29571 Art. 155: Cites Art. 153 of LEY-29571, which does not exist in LEY-29571 -/
def ev_F_15c9bafc15 : Evidence := Evidence.missingArt law_LEY_29571 "153" "" "b. Tener las finalidades señaladas en el artículo 153, bien sea de carácter general, bien en relación con productos o servicios determinados." "" "b. Tener las finalidades señaladas en el artículo 153, bien sea de carácter general, bien en relación con productos o servicios determinados."
theorem fault_F_15c9bafc15_ok : ev_F_15c9bafc15.check = true := by decide +kernel
theorem fault_F_15c9bafc15_holds : ev_F_15c9bafc15.Holds := Evidence.check_sound fault_F_15c9bafc15_ok

/-- repealedArt in DS-055-99-EF Art. 35: Relative 'el artículo anterior' points to Art. 34-A of DS-055-99-EF, which is repealed -/
def ev_F_c88be6a955 : Evidence := Evidence.repealedArt law_DS_055_99_EF 36 "34-A" "" "El saldo a favor establecido en el artículo anterior se deducirá del Impuesto Bruto, si" " lo hubiere, de cargo del mismo sujeto. De no ser posible esa deducción en el período por no existir operaciones gravadas o ser éstas insuficientes para absorber dicho saldo, el exportador podrá compensarlo automáticamente con la deuda tributaria por pagos a cuenta y de regularización del Impuesto a la Renta." "El saldo a favor establecido en el artículo anterior se deducirá del Impuesto Bruto, si lo hubiere, de cargo del mismo sujeto. De no ser posible esa deducción en el período por no existir operaciones gravadas o ser éstas insuficientes para absorber dicho saldo, el exportador podrá compensarlo automáticamente con la deuda tributaria por pagos a cuenta y de regularización del Impuesto a la Renta."
theorem fault_F_c88be6a955_ok : ev_F_c88be6a955.check = true := by decide +kernel
theorem fault_F_c88be6a955_holds : ev_F_c88be6a955.Holds := Evidence.check_sound fault_F_c88be6a955_ok

/-- repealedArt in RM-010-93-JUS Art. 478: Cites Art. 471 of RM-010-93-JUS, which is repealed in SPIJ -/
def ev_F_ca16afbcd3 : Evidence := Evidence.repealedArt law_RM_010_93_JUS 482 "471" "10. Cincuenta días para la realización de la audiencia de " "pruebas, conforme al segundo párrafo del Artículo 471.\n11. Diez días contados desde realizada la audiencia de pruebas, para la realización" " de las audiencias especial y complementaria, de ser el caso." "10. Cincuenta días para la realización de la audiencia de pruebas, conforme al segundo párrafo del Artículo 471.\n11. Diez días contados desde realizada la audiencia de pruebas, para la realización de las audiencias especial y complementaria, de ser el caso."
theorem fault_F_ca16afbcd3_ok : ev_F_ca16afbcd3.check = true := by decide +kernel
theorem fault_F_ca16afbcd3_holds : ev_F_ca16afbcd3.Holds := Evidence.check_sound fault_F_ca16afbcd3_ok

/-- repealedLaw in LEY-32069 Art. 92: In-force article cites TUO anterior de la Ley Nº 27444 (D.S. Nº 004-2019-JUS, derogado) (repealed by DS-006-2026-JUS) -/
def ev_F_06ac0bedae : Evidence := Evidence.repealedLaw law_DS_004_2019_JUS "dentro del marco de lo establecido en el capítulo III, Procedimiento Sancionador, del Título IV del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento " "Administrativo General, aprobado mediante Decreto Supremo 004-2019-JUS, de acuerdo a cada tipo infractor." " El Tribunal de Contrataciones Públicas debe motivar su decisión cuando se pronuncia sobre estos aspectos." "dentro del marco de lo establecido en el capítulo III, Procedimiento Sancionador, del Título IV del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento Administrativo General, aprobado mediante Decreto Supremo 004-2019-JUS, de acuerdo a cada tipo infractor. El Tribunal de Contrataciones Públicas debe motivar su decisión cuando se pronuncia sobre estos aspectos."
theorem fault_F_06ac0bedae_ok : ev_F_06ac0bedae.check = true := by decide +kernel
theorem fault_F_06ac0bedae_holds : ev_F_06ac0bedae.Holds := Evidence.check_sound fault_F_06ac0bedae_ok

/-- unbalancedDelims in DS-156-2004-EF Art. 17: Unbalanced parentheses in Art. 17 of DS-156-2004-EF -/
def ev_F_124cdfcf48 : Evidence := Evidence.unbalancedDelims "I) Los predios cuya titularidad corresponda a organizaciones sindicales, debidamente reconocidas por el Ministerio de Trabajo y Promoción Social, siempre y cuando los predios se destinen a los fines específicos de la organización."
theorem fault_F_124cdfcf48_ok : ev_F_124cdfcf48.check = true := by decide +kernel
theorem fault_F_124cdfcf48_holds : ev_F_124cdfcf48.Holds := Evidence.check_sound fault_F_124cdfcf48_ok

/-- unbalancedDelims in LEY-27785 Art. 17: Unbalanced parentheses in Art. 17 of LEY-27785 -/
def ev_F_76249472fc : Evidence := Evidence.unbalancedDelims "R. N° 391-2008-CG(Aprueban Modelo de Categorización de Entidades para establecer niveles remunerativos de Jefes de los Órganos de Control Institucional de las Entidades bajo el"
theorem fault_F_76249472fc_ok : ev_F_76249472fc.check = true := by decide +kernel
theorem fault_F_76249472fc_holds : ev_F_76249472fc.Holds := Evidence.check_sound fault_F_76249472fc_ok

/-- unbalancedDelims in LEY-27867 Art. 48: Unbalanced parentheses in Art. 48 of LEY-27867 -/
def ev_F_aeaa4dbe31 : Evidence := Evidence.unbalancedDelims "I) Fomentar la formación profesional de los recursos humanos de las empresas de la región como un mecanismo de mejoramiento de los ingresos, la productividad y competitividad a través de actividades de capacitación, provisión de información y transferencia tecnológica."
theorem fault_F_aeaa4dbe31_ok : ev_F_aeaa4dbe31.check = true := by decide +kernel
theorem fault_F_aeaa4dbe31_holds : ev_F_aeaa4dbe31.Holds := Evidence.check_sound fault_F_aeaa4dbe31_ok

end PeLaw.Faults.F03
