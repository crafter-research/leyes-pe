import PeLaw.Kernel
import PeLaw.Data.D00
import PeLaw.Data.D01
import PeLaw.Data.D02
import PeLaw.Data.D03
import PeLaw.Data.D04
import PeLaw.Data.D06
import PeLaw.Data.D07

namespace PeLaw.Faults.F04
open PeLaw
open PeLaw.Data.D00
open PeLaw.Data.D01
open PeLaw.Data.D02
open PeLaw.Data.D03
open PeLaw.Data.D04
open PeLaw.Data.D06
open PeLaw.Data.D07

/-- duplicateArt in DL-635 Art. 189-B: Duplicate article designation '189-B' (3 occurrences) in DL-635 -/
def ev_F_5d4b03c12f : Evidence := Evidence.duplicateArt law_DL_635 "189-B"
theorem fault_F_5d4b03c12f_ok : ev_F_5d4b03c12f.check = true := by decide +kernel
theorem fault_F_5d4b03c12f_holds : ev_F_5d4b03c12f.Holds := Evidence.check_sound fault_F_5d4b03c12f_ok

/-- duplicateArt in DL-635 Art. 216: Duplicate article designation '216' (2 occurrences) in DL-635 -/
def ev_F_985a948cea : Evidence := Evidence.duplicateArt law_DL_635 "216"
theorem fault_F_985a948cea_ok : ev_F_985a948cea.check = true := by decide +kernel
theorem fault_F_985a948cea_holds : ev_F_985a948cea.Holds := Evidence.check_sound fault_F_985a948cea_ok

/-- duplicateArt in DL-635 Art. 272: Duplicate article designation '272' (2 occurrences) in DL-635 -/
def ev_F_6374675a3b : Evidence := Evidence.duplicateArt law_DL_635 "272"
theorem fault_F_6374675a3b_ok : ev_F_6374675a3b.check = true := by decide +kernel
theorem fault_F_6374675a3b_holds : ev_F_6374675a3b.Holds := Evidence.check_sound fault_F_6374675a3b_ok

/-- duplicateArt in DL-635 Art. 317: Duplicate article designation '317' (2 occurrences) in DL-635 -/
def ev_F_b7ea2a214e : Evidence := Evidence.duplicateArt law_DL_635 "317"
theorem fault_F_b7ea2a214e_ok : ev_F_b7ea2a214e.check = true := by decide +kernel
theorem fault_F_b7ea2a214e_holds : ev_F_b7ea2a214e.Holds := Evidence.check_sound fault_F_b7ea2a214e_ok

/-- duplicateArt in DL-635 Art. 75: Duplicate article designation '75' (4 occurrences) in DL-635 -/
def ev_F_b3e7868ce6 : Evidence := Evidence.duplicateArt law_DL_635 "75"
theorem fault_F_b3e7868ce6_ok : ev_F_b3e7868ce6.check = true := by decide +kernel
theorem fault_F_b3e7868ce6_holds : ev_F_b3e7868ce6.Holds := Evidence.check_sound fault_F_b3e7868ce6_ok

/-- duplicateArt in DS-179-2004-EF Art. 2: Duplicate article designation '2' (2 occurrences) in DS-179-2004-EF -/
def ev_F_7b4ec4b126 : Evidence := Evidence.duplicateArt law_DS_179_2004_EF "2"
theorem fault_F_7b4ec4b126_ok : ev_F_7b4ec4b126.check = true := by decide +kernel
theorem fault_F_7b4ec4b126_holds : ev_F_7b4ec4b126.Holds := Evidence.check_sound fault_F_7b4ec4b126_ok

/-- skippedArt in DL-635 Art. 262: Skipped article number 263 between Art. 262 and Art. 264 in DL-635 -/
def ev_F_5041d5e179 : Evidence := Evidence.skippedArt law_DL_635 311 312 "262" "264" "263"
theorem fault_F_5041d5e179_ok : ev_F_5041d5e179.check = true := by decide +kernel
theorem fault_F_5041d5e179_holds : ev_F_5041d5e179.Holds := Evidence.check_sound fault_F_5041d5e179_ok

/-- skippedArt in LEY-26487 Art. 11: Skipped article number 12 between Art. 11 and Art. 13 in LEY-26487 -/
def ev_F_254efecab4 : Evidence := Evidence.skippedArt law_LEY_26487 10 11 "11" "13" "12"
theorem fault_F_254efecab4_ok : ev_F_254efecab4.check = true := by decide +kernel
theorem fault_F_254efecab4_holds : ev_F_254efecab4.Holds := Evidence.check_sound fault_F_254efecab4_ok

/-- skippedArt in LEY-26859 Art. 326: Skipped article number 327 between Art. 326 and Art. 328 in LEY-26859 -/
def ev_F_150b57af0b : Evidence := Evidence.skippedArt law_LEY_26859 350 351 "326" "328" "327"
theorem fault_F_150b57af0b_ok : ev_F_150b57af0b.check = true := by decide +kernel
theorem fault_F_150b57af0b_holds : ev_F_150b57af0b.Holds := Evidence.check_sound fault_F_150b57af0b_ok

/-- staleAgency in DL-957 Art. 167: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 167 of DL-957. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_ad40c3b2c5 : Evidence := Evidence.staleAgency "e la Nación, Fiscales Supremos, miembros del " "Consejo Nacional de la Magistratura" ", Jurado Nacional de Elecciones y del Consejo" "e la Nación, Fiscales Supremos, miembros del Consejo Nacional de la Magistratura, Jurado Nacional de Elecciones y del Consejo" "República, Presidente del Consejo de Ministros, Congresistas, Ministros de Estado, Magistrados del Tribunal Constitucional, Vocales de la Corte Suprema, Fiscal d" " Supremo de Justicia Militar, Comandantes Generales de los Institutos Armados, Director General de la Policía Nacional, Presidente del Banco Central de Reserva," "República, Presidente del Consejo de Ministros, Congresistas, Ministros de Estado, Magistrados del Tribunal Constitucional, Vocales de la Corte Suprema, Fiscal de la Nación, Fiscales Supremos, miembros del Consejo Nacional de la Magistratura, Jurado Nacional de Elecciones y del Consejo Supremo de Justicia Militar, Comandantes Generales de los Institutos Armados, Director General de la Policía Nacional, Presidente del Banco Central de Reserva,"
theorem fault_F_ad40c3b2c5_ok : ev_F_ad40c3b2c5.check = true := by decide +kernel
theorem fault_F_ad40c3b2c5_holds : ev_F_ad40c3b2c5.Holds := Evidence.check_sound fault_F_ad40c3b2c5_ok

/-- staleAgency in LEY-26497 Art. 10: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 10 of LEY-26497. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_563506ea2c : Evidence := Evidence.staleAgency "es nombrado mediante concurso público por el " "Consejo Nacional de la Magistratura" ". Ejerce el cargo por un período renovable de" "es nombrado mediante concurso público por el Consejo Nacional de la Magistratura. Ejerce el cargo por un período renovable de" "Artículo 10.- El jefe del Registro Nacional de Identificación y Estado Civil " " cuatro (4) años, conforme al artículo 183 de la Constitución Política del Perú." "Artículo 10.- El jefe del Registro Nacional de Identificación y Estado Civil es nombrado mediante concurso público por el Consejo Nacional de la Magistratura. Ejerce el cargo por un período renovable de cuatro (4) años, conforme al artículo 183 de la Constitución Política del Perú."
theorem fault_F_563506ea2c_ok : ev_F_563506ea2c.check = true := by decide +kernel
theorem fault_F_563506ea2c_holds : ev_F_563506ea2c.Holds := Evidence.check_sound fault_F_563506ea2c_ok

/-- staleAgency in LEY-26859 Art. 107: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 107 of LEY-26859. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_115ded1a40 : Evidence := Evidence.staleAgency "os miembros del Tribunal Constitucional, del " "Consejo Nacional de la Magistratura" ", del Poder Judicial, del Ministerio Público," "os miembros del Tribunal Constitucional, del Consejo Nacional de la Magistratura, del Poder Judicial, del Ministerio Público," "b. L" " de los organismos integrantes del Sistema Electoral y el Defensor del Pueblo, si no han dejado el cargo 6 (seis) meses antes de la elección;" "b. Los miembros del Tribunal Constitucional, del Consejo Nacional de la Magistratura, del Poder Judicial, del Ministerio Público, de los organismos integrantes del Sistema Electoral y el Defensor del Pueblo, si no han dejado el cargo 6 (seis) meses antes de la elección;"
theorem fault_F_115ded1a40_ok : ev_F_115ded1a40.check = true := by decide +kernel
theorem fault_F_115ded1a40_holds : ev_F_115ded1a40.Holds := Evidence.check_sound fault_F_115ded1a40_ok

/-- staleAgency in LEY-27287 Art. 245: Obsolete institution 'CONASEV' cited in live Art. 245 of LEY-27287. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_ee5b663ff2 : Evidence := Evidence.staleAgency "fiere, operará mediante anotación en cuenta. " "CONASEV" " queda facultada para expedir las disposicion" "fiere, operará mediante anotación en cuenta. CONASEV queda facultada para expedir las disposicion" "propietario del Título de Crédito Hipotecario Negociable en tales registros. Asimismo, la transferencia del referido título valor, conjuntamente con los derechos que con" "es complementarias aplicables a la representación del Título de Crédito Hipotecario Negociable mediante anotación en cuenta.”" "propietario del Título de Crédito Hipotecario Negociable en tales registros. Asimismo, la transferencia del referido título valor, conjuntamente con los derechos que confiere, operará mediante anotación en cuenta. CONASEV queda facultada para expedir las disposiciones complementarias aplicables a la representación del Título de Crédito Hipotecario Negociable mediante anotación en cuenta.”"
theorem fault_F_ee5b663ff2_ok : ev_F_ee5b663ff2.check = true := by decide +kernel
theorem fault_F_ee5b663ff2_holds : ev_F_ee5b663ff2.Holds := Evidence.check_sound fault_F_ee5b663ff2_ok

/-- staleAgency in LEY-27337 Art. 152: Obsolete institution 'PROMUDEH' cited in live Art. 152 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_fde6c80b9b : Evidence := Evidence.staleAgency "ivel nacional y coordina sus acciones con el " "PROMUDEH" " y con las instituciones debidamente autoriza" "ivel nacional y coordina sus acciones con el PROMUDEH y con las instituciones debidamente autoriza" "La Policía especializada está organizada a n" "das." "La Policía especializada está organizada a nivel nacional y coordina sus acciones con el PROMUDEH y con las instituciones debidamente autorizadas."
theorem fault_F_fde6c80b9b_ok : ev_F_fde6c80b9b.check = true := by decide +kernel
theorem fault_F_fde6c80b9b_holds : ev_F_fde6c80b9b.Holds := Evidence.check_sound fault_F_fde6c80b9b_ok

/-- staleAgency in LEY-27337 Art. 32: Obsolete institution 'PROMUDEH' cited in live Art. 32 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_6a110f3568 : Evidence := Evidence.staleAgency "ctrices de carácter público, dictadas por el " "PROMUDEH" ", cuyo objetivo superior es garantizar sus de" "ctrices de carácter público, dictadas por el PROMUDEH, cuyo objetivo superior es garantizar sus de" "La política de promoción, protección y atención al niño y al adolescente es el conjunto de orientaciones y dire" "rechos consagrados en la normatividad." "La política de promoción, protección y atención al niño y al adolescente es el conjunto de orientaciones y directrices de carácter público, dictadas por el PROMUDEH, cuyo objetivo superior es garantizar sus derechos consagrados en la normatividad."
theorem fault_F_6a110f3568_ok : ev_F_6a110f3568.check = true := by decide +kernel
theorem fault_F_6a110f3568_holds : ev_F_6a110f3568.Holds := Evidence.check_sound fault_F_6a110f3568_ok

/-- staleAgency in LEY-27337 Art. 49: Obsolete institution 'PROMUDEH' cited in live Art. 49 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_46cf660ca8 : Evidence := Evidence.staleAgency "ión al adolescente trabajador corresponde al " "PROMUDEH" " en forma coordinada y complementaria con los" "ión al adolescente trabajador corresponde al PROMUDEH en forma coordinada y complementaria con los" "La protecc" " Sectores Trabajo, Salud y Educación, así como con los Gobiernos Regionales y Municipales." "La protección al adolescente trabajador corresponde al PROMUDEH en forma coordinada y complementaria con los Sectores Trabajo, Salud y Educación, así como con los Gobiernos Regionales y Municipales."
theorem fault_F_46cf660ca8_ok : ev_F_46cf660ca8.check = true := by decide +kernel
theorem fault_F_46cf660ca8_holds : ev_F_46cf660ca8.Holds := Evidence.check_sound fault_F_46cf660ca8_ok

/-- staleAgency in LEY-28611 Art. 32: Obsolete institution 'CONAM' cited in live Art. 32 of LEY-28611. Absorbido por el Ministerio del Ambiente - MINAM (D.L. N.° 1013, 2008) -/
def ev_F_6e24c1542c : Evidence := Evidence.staleAgency "D. CONSEJO DIRECTIVO N° 003-2007-" "CONAM" "-CD (Aprueban propuesta de Decreto Supremo pa" "D. CONSEJO DIRECTIVO N° 003-2007-CONAM-CD (Aprueban propuesta de Decreto Supremo pa" "" "ra la Aprobación de los Estándares de Calidad Ambiental (ECA) para Agua y su Estrategia de Implementación)" "D. CONSEJO DIRECTIVO N° 003-2007-CONAM-CD (Aprueban propuesta de Decreto Supremo para la Aprobación de los Estándares de Calidad Ambiental (ECA) para Agua y su Estrategia de Implementación)"
theorem fault_F_6e24c1542c_ok : ev_F_6e24c1542c.check = true := by decide +kernel
theorem fault_F_6e24c1542c_holds : ev_F_6e24c1542c.Holds := Evidence.check_sound fault_F_6e24c1542c_ok

/-- missingArt in DL-635 Art. 319: Cites Art. 313 of DL-635, which does not exist in DL-635 -/
def ev_F_1ef3d87e9e : Evidence := Evidence.missingArt law_DL_635 "313" "6.- Privativa de libertad no menor de veinte años, si como efecto de " "la comisión de los hechos contenidos en el artículo 313 se producen lesiones graves o muerte, siempre que el agente haya podido prever" " estos resultados." "6.- Privativa de libertad no menor de veinte años, si como efecto de la comisión de los hechos contenidos en el artículo 313 se producen lesiones graves o muerte, siempre que el agente haya podido prever estos resultados."
theorem fault_F_1ef3d87e9e_ok : ev_F_1ef3d87e9e.check = true := by decide +kernel
theorem fault_F_1ef3d87e9e_holds : ev_F_1ef3d87e9e.Holds := Evidence.check_sound fault_F_1ef3d87e9e_ok

/-- missingArt in DL-957 Art. 372: Cites Art. 108-B of DL-957, which does not exist in DL-957 -/
def ev_F_da0164858d : Evidence := Evidence.missingArt law_DL_957 "108-B" "dictará en esa misma sesión o en la siguiente, que no podrá postergarse por más de cuarenta y ocho horas, bajo sanción de nulidad del juicio. La reducción de la " "pena no procede en el delito previsto en el artículo 108-B y en los delitos previstos en el Libro Segundo, Título IV, Capítulo I: artículos" " 153, 153-A, 153-B, 153-C, 153-D, 153-E, 153-F, 153-G, 153-H, 153-I, 153-J y Capítulos IX, X y XI del Código Penal." "dictará en esa misma sesión o en la siguiente, que no podrá postergarse por más de cuarenta y ocho horas, bajo sanción de nulidad del juicio. La reducción de la pena no procede en el delito previsto en el artículo 108-B y en los delitos previstos en el Libro Segundo, Título IV, Capítulo I: artículos 153, 153-A, 153-B, 153-C, 153-D, 153-E, 153-F, 153-G, 153-H, 153-I, 153-J y Capítulos IX, X y XI del Código Penal."
theorem fault_F_da0164858d_ok : ev_F_da0164858d.check = true := by decide +kernel
theorem fault_F_da0164858d_holds : ev_F_da0164858d.Holds := Evidence.check_sound fault_F_da0164858d_ok

/-- missingArt in LEY-26702 Art. 95: Cites Art. 249 of DL-635, which does not exist in DL-635 -/
def ev_F_d58a04f4ca : Evidence := Evidence.missingArt law_DL_635 "249" "reserva también es aplicable a los terceros considerados en el numeral 3 del Artículo 99. La infracción de esta obligación se considera falta grave sin perjuicio " "de la responsabilidad que determina el Artículo 249 del Código Penal.\"" "" "reserva también es aplicable a los terceros considerados en el numeral 3 del Artículo 99. La infracción de esta obligación se considera falta grave sin perjuicio de la responsabilidad que determina el Artículo 249 del Código Penal.\""
theorem fault_F_d58a04f4ca_ok : ev_F_d58a04f4ca.check = true := by decide +kernel
theorem fault_F_d58a04f4ca_holds : ev_F_d58a04f4ca.Holds := Evidence.check_sound fault_F_d58a04f4ca_ok

/-- missingArt in LEY-32069 Art. 100: Cites Art. 252 of DS-006-2026-JUS, which does not exist in DS-006-2026-JUS -/
def ev_F_9d9d0b078b : Evidence := Evidence.missingArt law_DS_006_2026_JUS "252" "100.3. Las infracciones establecidas en el presente artículo prescriben, a los cuatro años de cometidas, " "en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento Administrativo" " General, aprobado mediante Decreto Supremo 004-2019-JUS." "100.3. Las infracciones establecidas en el presente artículo prescriben, a los cuatro años de cometidas, en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento Administrativo General, aprobado mediante Decreto Supremo 004-2019-JUS."
theorem fault_F_9d9d0b078b_ok : ev_F_9d9d0b078b.check = true := by decide +kernel
theorem fault_F_9d9d0b078b_holds : ev_F_9d9d0b078b.Holds := Evidence.check_sound fault_F_9d9d0b078b_ok

/-- repealedArt in LEY-26702 Art. 289: Cites Art. 290 of LEY-26702, which is repealed in SPIJ -/
def ev_F_12db36b962 : Evidence := Evidence.repealedArt law_LEY_26702 292 "290" "4. Las cooperativas pueden realizar las operaciones señaladas en los numerales 2, 3b), 4, 6, 11, 15, 23, 28, 29 y 39 del artículo 221 y en el numeral iii del inciso 14 del artículo 275 de la presente ley. Las demás operaciones señaladas en el artículo 221 también podrán ser realizadas por estas empresas " "cuando cumplan los requisitos contenidos en el artículo 290;\n5. Serán de aplicación a estas sociedades las normas contenidas en la presente" " ley; y se encuentran sujetas a la supervisión directa de la Superintendencia." "4. Las cooperativas pueden realizar las operaciones señaladas en los numerales 2, 3b), 4, 6, 11, 15, 23, 28, 29 y 39 del artículo 221 y en el numeral iii del inciso 14 del artículo 275 de la presente ley. Las demás operaciones señaladas en el artículo 221 también podrán ser realizadas por estas empresas cuando cumplan los requisitos contenidos en el artículo 290;\n5. Serán de aplicación a estas sociedades las normas contenidas en la presente ley; y se encuentran sujetas a la supervisión directa de la Superintendencia."
theorem fault_F_12db36b962_ok : ev_F_12db36b962.check = true := by decide +kernel
theorem fault_F_12db36b962_holds : ev_F_12db36b962.Holds := Evidence.check_sound fault_F_12db36b962_ok

/-- repealedArt in RM-010-93-JUS Art. 480: Cites Art. 326 of RM-010-93-JUS, which is repealed in SPIJ -/
def ev_F_1aeb0b8cb7 : Evidence := Evidence.repealedArt law_RM_010_93_JUS 336 "326" "Estos procesos solo se impulsarán a pedido de parte. Cuando haya hijos menores de edad, tanto el demandante como el demandado deberán anexar a su demanda o contestación una propuesta respecto a las pretensiones de tenencia, régimen de visitas y alimentos. El Juez evalúa las coincidencias entre las propuestas y atendiendo a la naturaleza de las pretensiones, puede citar a una audiencia " "complementaria conforme lo establece el artículo 326 del Código Procesal Civil, en la cual oirá a los niños, niñas y adolescentes" " sobre los cuales versa el acuerdo." "Estos procesos solo se impulsarán a pedido de parte. Cuando haya hijos menores de edad, tanto el demandante como el demandado deberán anexar a su demanda o contestación una propuesta respecto a las pretensiones de tenencia, régimen de visitas y alimentos. El Juez evalúa las coincidencias entre las propuestas y atendiendo a la naturaleza de las pretensiones, puede citar a una audiencia complementaria conforme lo establece el artículo 326 del Código Procesal Civil, en la cual oirá a los niños, niñas y adolescentes sobre los cuales versa el acuerdo."
theorem fault_F_1aeb0b8cb7_ok : ev_F_1aeb0b8cb7.check = true := by decide +kernel
theorem fault_F_1aeb0b8cb7_holds : ev_F_1aeb0b8cb7.Holds := Evidence.check_sound fault_F_1aeb0b8cb7_ok

/-- repealedLaw in LEY-32069 Art. 93: In-force article cites TUO anterior de la Ley Nº 27444 (D.S. Nº 004-2019-JUS, derogado) (repealed by DS-006-2026-JUS) -/
def ev_F_ffb0e09f06 : Evidence := Evidence.repealedLaw law_DS_004_2019_JUS "93.1. Las infracciones establecidas en la presente ley prescriben, para efectos de las sanciones, a los cuatro años de cometida de acuerdo con la clasificación de tipos infractores, en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento " "Administrativo General, aprobado mediante Decreto Supremo 004-2019-JUS." "" "93.1. Las infracciones establecidas en la presente ley prescriben, para efectos de las sanciones, a los cuatro años de cometida de acuerdo con la clasificación de tipos infractores, en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento Administrativo General, aprobado mediante Decreto Supremo 004-2019-JUS."
theorem fault_F_ffb0e09f06_ok : ev_F_ffb0e09f06.check = true := by decide +kernel
theorem fault_F_ffb0e09f06_holds : ev_F_ffb0e09f06.Holds := Evidence.check_sound fault_F_ffb0e09f06_ok

/-- unbalancedDelims in DS-179-2004-EF Art. 19: Unbalanced parentheses in Art. 19 of DS-179-2004-EF -/
def ev_F_6bbccbfc4e : Evidence := Evidence.unbalancedDelims "I) la ganancia de capital proveniente de:"
theorem fault_F_6bbccbfc4e_ok : ev_F_6bbccbfc4e.check = true := by decide +kernel
theorem fault_F_6bbccbfc4e_holds : ev_F_6bbccbfc4e.Holds := Evidence.check_sound fault_F_6bbccbfc4e_ok

/-- unbalancedDelims in LEY-27785 Art. 22: Unbalanced parentheses in Art. 22 of LEY-27785 -/
def ev_F_8ece756d20 : Evidence := Evidence.unbalancedDelims "COMUNICADO N° 010-2006-CG (Aplicación de la Directiva Nº 012-2000-CG/OATJ-PRO “Autorización previa a la ejecución y pago de"
theorem fault_F_8ece756d20_ok : ev_F_8ece756d20.check = true := by decide +kernel
theorem fault_F_8ece756d20_holds : ev_F_8ece756d20.Holds := Evidence.check_sound fault_F_8ece756d20_ok

/-- unbalancedDelims in LEY-27867 Art. 49: Unbalanced parentheses in Art. 49 of LEY-27867 -/
def ev_F_7690264b6f : Evidence := Evidence.unbalancedDelims "I) Planificar, financiar y ejecutar los proyectos de infraestructura sanitaria y equipamiento, promoviendo el desarrollo tecnológico en salud en el ámbito regional."
theorem fault_F_7690264b6f_ok : ev_F_7690264b6f.check = true := by decide +kernel
theorem fault_F_7690264b6f_holds : ev_F_7690264b6f.Holds := Evidence.check_sound fault_F_7690264b6f_ok

end PeLaw.Faults.F04
