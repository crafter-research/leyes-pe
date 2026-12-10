import PeLaw.Kernel
import PeLaw.Data.D00
import PeLaw.Data.D02
import PeLaw.Data.D03
import PeLaw.Data.D04
import PeLaw.Data.D05
import PeLaw.Data.D06
import PeLaw.Data.D07

namespace PeLaw.Faults.F02
open PeLaw
open PeLaw.Data.D00
open PeLaw.Data.D02
open PeLaw.Data.D03
open PeLaw.Data.D04
open PeLaw.Data.D05
open PeLaw.Data.D06
open PeLaw.Data.D07

/-- duplicateArt in DL-635 Art. 170: Duplicate article designation '170' (3 occurrences) in DL-635 -/
def ev_F_82dc490dc2 : Evidence := Evidence.duplicateArt law_DL_635 "170"
theorem fault_F_82dc490dc2_ok : ev_F_82dc490dc2.check = true := by decide +kernel
theorem fault_F_82dc490dc2_holds : ev_F_82dc490dc2.Holds := Evidence.check_sound fault_F_82dc490dc2_ok

/-- duplicateArt in DL-635 Art. 203: Duplicate article designation '203' (2 occurrences) in DL-635 -/
def ev_F_65e1bca3ff : Evidence := Evidence.duplicateArt law_DL_635 "203"
theorem fault_F_65e1bca3ff_ok : ev_F_65e1bca3ff.check = true := by decide +kernel
theorem fault_F_65e1bca3ff_holds : ev_F_65e1bca3ff.Holds := Evidence.check_sound fault_F_65e1bca3ff_ok

/-- duplicateArt in DL-635 Art. 233: Duplicate article designation '233' (18 occurrences) in DL-635 -/
def ev_F_d1d0a34615 : Evidence := Evidence.duplicateArt law_DL_635 "233"
theorem fault_F_d1d0a34615_ok : ev_F_d1d0a34615.check = true := by decide +kernel
theorem fault_F_d1d0a34615_holds : ev_F_d1d0a34615.Holds := Evidence.check_sound fault_F_d1d0a34615_ok

/-- duplicateArt in DL-635 Art. 305: Duplicate article designation '305' (3 occurrences) in DL-635 -/
def ev_F_7709412c2d : Evidence := Evidence.duplicateArt law_DL_635 "305"
theorem fault_F_7709412c2d_ok : ev_F_7709412c2d.check = true := by decide +kernel
theorem fault_F_7709412c2d_holds : ev_F_7709412c2d.Holds := Evidence.check_sound fault_F_7709412c2d_ok

/-- duplicateArt in DL-635 Art. 50-A: Duplicate article designation '50-A' (3 occurrences) in DL-635 -/
def ev_F_1cb9417d12 : Evidence := Evidence.duplicateArt law_DL_635 "50-A"
theorem fault_F_1cb9417d12_ok : ev_F_1cb9417d12.check = true := by decide +kernel
theorem fault_F_1cb9417d12_holds : ev_F_1cb9417d12.Holds := Evidence.check_sound fault_F_1cb9417d12_ok

/-- duplicateArt in DS-133-2013-EF Art. 3: Duplicate article designation '3' (2 occurrences) in DS-133-2013-EF -/
def ev_F_d3a735c210 : Evidence := Evidence.duplicateArt law_DS_133_2013_EF "3"
theorem fault_F_d3a735c210_ok : ev_F_d3a735c210.check = true := by decide +kernel
theorem fault_F_d3a735c210_holds : ev_F_d3a735c210.Holds := Evidence.check_sound fault_F_d3a735c210_ok

/-- duplicateArt in RM-010-93-JUS Art. 647: Duplicate article designation '647' (2 occurrences) in RM-010-93-JUS -/
def ev_F_34261e22ba : Evidence := Evidence.duplicateArt law_RM_010_93_JUS "647"
theorem fault_F_34261e22ba_ok : ev_F_34261e22ba.check = true := by decide +kernel
theorem fault_F_34261e22ba_holds : ev_F_34261e22ba.Holds := Evidence.check_sound fault_F_34261e22ba_ok

/-- skippedArt in DS-179-2004-EF Art. 48: Skipped article number 49 between Art. 48 and Art. 50 in DS-179-2004-EF -/
def ev_F_a9dfb87c46 : Evidence := Evidence.skippedArt law_DS_179_2004_EF 58 60 "48" "50" "49"
theorem fault_F_a9dfb87c46_ok : ev_F_a9dfb87c46.check = true := by decide +kernel
theorem fault_F_a9dfb87c46_holds : ev_F_a9dfb87c46.Holds := Evidence.check_sound fault_F_a9dfb87c46_ok

/-- skippedArt in LEY-26702 Art. 207: Skipped article number 208 between Art. 207 and Art. 209 in LEY-26702 -/
def ev_F_03f6b27a55 : Evidence := Evidence.skippedArt law_LEY_26702 210 211 "207" "209" "208"
theorem fault_F_03f6b27a55_ok : ev_F_03f6b27a55.check = true := by decide +kernel
theorem fault_F_03f6b27a55_holds : ev_F_03f6b27a55.Holds := Evidence.check_sound fault_F_03f6b27a55_ok

/-- staleAgency in DL-1440 Art. 28: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 28 of DL-1440. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_eeeb3b3d64 : Evidence := Evidence.staleAgency "o Nacional de Identificación y Estado Civil, " "Consejo Nacional de la Magistratura" ", Defensoría del Pueblo, Contraloría General " "o Nacional de Identificación y Estado Civil, Consejo Nacional de la Magistratura, Defensoría del Pueblo, Contraloría General " "comprendidos en el Gobierno Nacional, en calidad de Pliegos, el Ministerio Público, Jurado Nacional de Elecciones, Oficina Nacional de Procesos Electorales, Registr" "de la República, Tribunal Constitucional, Universidades Públicas, los organismos públicos del Poder Ejecutivo; y, demás Entidades que cuenten con un crédito presupuestario" "comprendidos en el Gobierno Nacional, en calidad de Pliegos, el Ministerio Público, Jurado Nacional de Elecciones, Oficina Nacional de Procesos Electorales, Registro Nacional de Identificación y Estado Civil, Consejo Nacional de la Magistratura, Defensoría del Pueblo, Contraloría General de la República, Tribunal Constitucional, Universidades Públicas, los organismos públicos del Poder Ejecutivo; y, demás Entidades que cuenten con un crédito presupuestario"
theorem fault_F_eeeb3b3d64_ok : ev_F_eeeb3b3d64.check = true := by decide +kernel
theorem fault_F_eeeb3b3d64_holds : ev_F_eeeb3b3d64.Holds := Evidence.check_sound fault_F_eeeb3b3d64_ok

/-- staleAgency in LEY-26487 Art. 15: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 15 of LEY-26487. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_f585914e13 : Evidence := Evidence.staleAgency "Artículo 15.- Corresponde al " "Consejo Nacional de la Magistratura" " declarar la vacancia del cargo de jefe de la" "Artículo 15.- Corresponde al Consejo Nacional de la Magistratura declarar la vacancia del cargo de jefe de la" "" " Oficina Nacional de Procesos Electorales, en un término no mayor de cinco (5) días en los casos previstos en los incisos a) y b), y en un plazo no mayor de treinta (30) días en los casos previstos en los incisos c) y d). El Consejo Nacional de la Magistratura deberá designar al reemplazante dentro de los cuarenticinco (45) días hábiles de declarada la vacancia." "Artículo 15.- Corresponde al Consejo Nacional de la Magistratura declarar la vacancia del cargo de jefe de la Oficina Nacional de Procesos Electorales, en un término no mayor de cinco (5) días en los casos previstos en los incisos a) y b), y en un plazo no mayor de treinta (30) días en los casos previstos en los incisos c) y d). El Consejo Nacional de la Magistratura deberá designar al reemplazante dentro de los cuarenticinco (45) días hábiles de declarada la vacancia."
theorem fault_F_f585914e13_ok : ev_F_f585914e13.check = true := by decide +kernel
theorem fault_F_f585914e13_holds : ev_F_f585914e13.Holds := Evidence.check_sound fault_F_f585914e13_ok

/-- staleAgency in LEY-26702 Art. 232: Obsolete institution 'CONASEV' cited in live Art. 232 of LEY-26702. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_7f2b03e12f : Evidence := Evidence.staleAgency " mobiliarios y se emitan por oferta pública, " "CONASEV" " procederá a inscribirlos en el Registro Públ" " mobiliarios y se emitan por oferta pública, CONASEV procederá a inscribirlos en el Registro Públ" "Para la emisión de tales instrumentos se requerirá opinión favorable de la Superintendencia. Asimismo, en los casos en que éstos tengan la condición de valores" "ico del Mercado de Valores, previa presentación de la resolución expedida por la Superintendencia, y de la documentación precisada en el artículo 18 de la Ley del Mercado de Valores." "Para la emisión de tales instrumentos se requerirá opinión favorable de la Superintendencia. Asimismo, en los casos en que éstos tengan la condición de valores mobiliarios y se emitan por oferta pública, CONASEV procederá a inscribirlos en el Registro Público del Mercado de Valores, previa presentación de la resolución expedida por la Superintendencia, y de la documentación precisada en el artículo 18 de la Ley del Mercado de Valores."
theorem fault_F_7f2b03e12f_ok : ev_F_7f2b03e12f.check = true := by decide +kernel
theorem fault_F_7f2b03e12f_holds : ev_F_7f2b03e12f.Holds := Evidence.check_sound fault_F_7f2b03e12f_ok

/-- staleAgency in LEY-26887 Art. 262-H: Obsolete institution 'CONASEV' cited in live Art. 262-H of LEY-26887. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_105fcc6463 : Evidence := Evidence.staleAgency "culo 262-H.- Sanciones y disposiciones de la " "CONASEV" "" "culo 262-H.- Sanciones y disposiciones de la CONASEV" "Artí" "" "Artículo 262-H.- Sanciones y disposiciones de la CONASEV"
theorem fault_F_105fcc6463_ok : ev_F_105fcc6463.check = true := by decide +kernel
theorem fault_F_105fcc6463_holds : ev_F_105fcc6463.Holds := Evidence.check_sound fault_F_105fcc6463_ok

/-- staleAgency in LEY-27287 Art. 276: Obsolete institution 'CONASEV' cited in live Art. 276 of LEY-27287. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_20baaa8426 : Evidence := Evidence.staleAgency "276.1 La Superintendencia, la " "CONASEV" " y la Superintendencia de Administradoras Pri" "276.1 La Superintendencia, la CONASEV y la Superintendencia de Administradoras Pri" "" "vadas de Fondos de Pensiones quedan facultadas a autorizar la creación, emisión, negociación y adquisición de valores mobiliarios e individuales por parte de las" "276.1 La Superintendencia, la CONASEV y la Superintendencia de Administradoras Privadas de Fondos de Pensiones quedan facultadas a autorizar la creación, emisión, negociación y adquisición de valores mobiliarios e individuales por parte de las"
theorem fault_F_20baaa8426_ok : ev_F_20baaa8426.check = true := by decide +kernel
theorem fault_F_20baaa8426_holds : ev_F_20baaa8426.Holds := Evidence.check_sound fault_F_20baaa8426_ok

/-- staleAgency in LEY-27337 Art. 30: Obsolete institution 'PROMUDEH' cited in live Art. 30 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_70047b6971 : Evidence := Evidence.staleAgency "El " "PROMUDEH" " articulará y orientará las acciones interins" "El PROMUDEH articulará y orientará las acciones interins" "" "titucionales del Sistema Nacional de Atención Integral que se ejecutan a través de los diversos organismos públicos y privados." "El PROMUDEH articulará y orientará las acciones interinstitucionales del Sistema Nacional de Atención Integral que se ejecutan a través de los diversos organismos públicos y privados."
theorem fault_F_70047b6971_ok : ev_F_70047b6971.check = true := by decide +kernel
theorem fault_F_70047b6971_holds : ev_F_70047b6971.Holds := Evidence.check_sound fault_F_70047b6971_ok

/-- staleAgency in LEY-27337 Art. 38: Obsolete institution 'PROMUDEH' cited in live Art. 38 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_e1b8fa83b7 : Evidence := Evidence.staleAgency "s procedimientos policiales y judiciales. El " "PROMUDEH" " promueve y establece programas preventivos d" "s procedimientos policiales y judiciales. El PROMUDEH promueve y establece programas preventivos d" "El Estado garantiza el respeto de los derechos de la víctima en todos lo" "e protección y atención, públicos y privados, tendentes a prevenir, atender y reducir los efectos de la violencia dirigida contra el niño o el adolescente." "El Estado garantiza el respeto de los derechos de la víctima en todos los procedimientos policiales y judiciales. El PROMUDEH promueve y establece programas preventivos de protección y atención, públicos y privados, tendentes a prevenir, atender y reducir los efectos de la violencia dirigida contra el niño o el adolescente."
theorem fault_F_e1b8fa83b7_ok : ev_F_e1b8fa83b7.check = true := by decide +kernel
theorem fault_F_e1b8fa83b7_holds : ev_F_e1b8fa83b7.Holds := Evidence.check_sound fault_F_e1b8fa83b7_ok

/-- staleAgency in LEY-28611 Art. 139: Obsolete institution 'CONAM' cited in live Art. 139 of LEY-28611. Absorbido por el Ministerio del Ambiente - MINAM (D.L. N.° 1013, 2008) -/
def ev_F_be8ad803ff : Evidence := Evidence.staleAgency "139.1 El Consejo Nacional del Ambiente - " "CONAM" ", implementa, dentro del Sistema Nacional de " "139.1 El Consejo Nacional del Ambiente - CONAM, implementa, dentro del Sistema Nacional de " "" "Información Ambiental, un Registro de Buenas Prácticas y de Infractores Ambientales, en el cual se registra a toda persona, natural o jurídica, que cumpla con sus compromisos ambientales y promueva buenas prácticas ambientales, así como de aquellos que no hayan cumplido con sus obligaciones ambientales y cuya responsabilidad haya sido determinada por la autoridad competente." "139.1 El Consejo Nacional del Ambiente - CONAM, implementa, dentro del Sistema Nacional de Información Ambiental, un Registro de Buenas Prácticas y de Infractores Ambientales, en el cual se registra a toda persona, natural o jurídica, que cumpla con sus compromisos ambientales y promueva buenas prácticas ambientales, así como de aquellos que no hayan cumplido con sus obligaciones ambientales y cuya responsabilidad haya sido determinada por la autoridad competente."
theorem fault_F_be8ad803ff_ok : ev_F_be8ad803ff.check = true := by decide +kernel
theorem fault_F_be8ad803ff_holds : ev_F_be8ad803ff.Holds := Evidence.check_sound fault_F_be8ad803ff_ok

/-- missingArt in DL-635 Art. 1: Cites Art. 233 of CON-1993, which does not exist in CON-1993 -/
def ev_F_d2b78c83d6 : Evidence := Evidence.missingArt law_CON_1993 "233" "" "1. En acatamiento del artículo 233 inciso 7) de la Constitución Política, se prescribe la aplicación de \"lo más" " favorable al reo en caso de conflicto en el tiempo de leyes penales\" (artículo 6). De esta manera el Proyecto sustituye el principio de la unidad de ley aplicable, ya fuese la precedente, la subsecuente, o la intermedia, según consagra el artículo 7 del Código Penal de 1924, por el nuevo principio de la combinación, que toma lo más benigno que tenga cada una de las normas sucesivas." "1. En acatamiento del artículo 233 inciso 7) de la Constitución Política, se prescribe la aplicación de \"lo más favorable al reo en caso de conflicto en el tiempo de leyes penales\" (artículo 6). De esta manera el Proyecto sustituye el principio de la unidad de ley aplicable, ya fuese la precedente, la subsecuente, o la intermedia, según consagra el artículo 7 del Código Penal de 1924, por el nuevo principio de la combinación, que toma lo más benigno que tenga cada una de las normas sucesivas."
theorem fault_F_d2b78c83d6_ok : ev_F_d2b78c83d6.check = true := by decide +kernel
theorem fault_F_d2b78c83d6_holds : ev_F_d2b78c83d6.Holds := Evidence.check_sound fault_F_d2b78c83d6_ok

/-- missingArt in DL-654 Art. TP-I: Cites Art. 234 of CON-1993, which does not exist in CON-1993 -/
def ev_F_6606f9630e : Evidence := Evidence.missingArt law_CON_1993 "234" "" "Artículo I.- Este Código, de acuerdo con el artículo 234 de la Constitución Política del Perú(*), regula la ejecución de las siguientes" " penas dictadas por los órganos jurisdiccionales competentes:" "Artículo I.- Este Código, de acuerdo con el artículo 234 de la Constitución Política del Perú(*), regula la ejecución de las siguientes penas dictadas por los órganos jurisdiccionales competentes:"
theorem fault_F_6606f9630e_ok : ev_F_6606f9630e.check = true := by decide +kernel
theorem fault_F_6606f9630e_holds : ev_F_6606f9630e.Holds := Evidence.check_sound fault_F_6606f9630e_ok

/-- missingArt in LEY-26702 Art. 351: Cites Art. 378 of DL-635, which does not exist in DL-635 -/
def ev_F_61718a2a87 : Evidence := Evidence.missingArt law_DL_635 "378" "Quien desatienda el requerimiento a que se refiere el párrafo anterior, queda incurso en el delito de abuso de " "autoridad previsto en el primer párrafo del artículo 378 del Código Penal.\nAdicionalmente, el Superintendente formulará la denuncia" " que corresponda, con el objeto de que se promueva acción penal contra los infractores, proceso en el cual la Superintendencia será considerada como agraviada. Le corresponde, por tanto, constituirse como parte civil y ofrecer las pruebas necesarias para esclarecer el delito." "Quien desatienda el requerimiento a que se refiere el párrafo anterior, queda incurso en el delito de abuso de autoridad previsto en el primer párrafo del artículo 378 del Código Penal.\nAdicionalmente, el Superintendente formulará la denuncia que corresponda, con el objeto de que se promueva acción penal contra los infractores, proceso en el cual la Superintendencia será considerada como agraviada. Le corresponde, por tanto, constituirse como parte civil y ofrecer las pruebas necesarias para esclarecer el delito."
theorem fault_F_61718a2a87_ok : ev_F_61718a2a87.check = true := by decide +kernel
theorem fault_F_61718a2a87_holds : ev_F_61718a2a87.Holds := Evidence.check_sound fault_F_61718a2a87_ok

/-- missingArt in LEY-28611 Art. 149: Cites Art. 402 of DL-635, which does not exist in DL-635 -/
def ev_F_2ed4d74a87 : Evidence := Evidence.missingArt law_DL_635 "402" "149.2 En las investigaciones penales por los delitos tipificados en el Título Décimo Tercero del Libro Segundo del Código Penal que sean desestimadas, el fiscal evaluará la configuración del delito " "de Denuncia Calumniosa, contemplado en el artículo 402 del Código Penal." "" "149.2 En las investigaciones penales por los delitos tipificados en el Título Décimo Tercero del Libro Segundo del Código Penal que sean desestimadas, el fiscal evaluará la configuración del delito de Denuncia Calumniosa, contemplado en el artículo 402 del Código Penal."
theorem fault_F_2ed4d74a87_ok : ev_F_2ed4d74a87.check = true := by decide +kernel
theorem fault_F_2ed4d74a87_holds : ev_F_2ed4d74a87.Holds := Evidence.check_sound fault_F_2ed4d74a87_ok

/-- repealedArt in DS-006-2026-JUS Art. 194: Cites Art. 713 of RM-010-93-JUS, which is repealed in SPIJ -/
def ev_F_d0b62a1b90 : Evidence := Evidence.repealedArt law_RM_010_93_JUS 737 "713" "6. En el caso de procedimientos trilaterales, las resoluciones finales que ordenen medidas correctivas constituyen títulos " "de ejecución conforme a lo dispuesto en el artículo 713 inciso 4) del Código Procesal Civil, modificado por la Ley Nº 28494, una vez" " que el acto quede firme o se haya agotado la vía administrativa." "6. En el caso de procedimientos trilaterales, las resoluciones finales que ordenen medidas correctivas constituyen títulos de ejecución conforme a lo dispuesto en el artículo 713 inciso 4) del Código Procesal Civil, modificado por la Ley Nº 28494, una vez que el acto quede firme o se haya agotado la vía administrativa."
theorem fault_F_d0b62a1b90_ok : ev_F_d0b62a1b90.check = true := by decide +kernel
theorem fault_F_d0b62a1b90_holds : ev_F_d0b62a1b90.Holds := Evidence.check_sound fault_F_d0b62a1b90_ok

/-- repealedArt in LEY-27809 Art. 74: Cites Art. 34 of LEY-27809, which is repealed in SPIJ -/
def ev_F_db1224d92f : Evidence := Evidence.repealedArt law_LEY_27809 43 "34" "74.7 Los acreedores que hayan obtenido el reconocimiento tardío de sus créditos tendrán derecho de voz y voto en la Junta de Acreedores, una vez adoptado el mencionado acuerdo de disolución y liquidación. En tal sentido, en este supuesto no será de " "aplicación lo establecido en el numeral 34.3 del Artículo 34 de la Ley.\n74.8 El fuero de atracción de créditos no comprende las deudas generadas" " por la implementación de la liquidación en marcha prevista en el numeral 74.2 del Artículo 74 de la Ley General del Sistema Concursal, debiendo dichas deudas ser canceladas a su vencimiento.”" "74.7 Los acreedores que hayan obtenido el reconocimiento tardío de sus créditos tendrán derecho de voz y voto en la Junta de Acreedores, una vez adoptado el mencionado acuerdo de disolución y liquidación. En tal sentido, en este supuesto no será de aplicación lo establecido en el numeral 34.3 del Artículo 34 de la Ley.\n74.8 El fuero de atracción de créditos no comprende las deudas generadas por la implementación de la liquidación en marcha prevista en el numeral 74.2 del Artículo 74 de la Ley General del Sistema Concursal, debiendo dichas deudas ser canceladas a su vencimiento.”"
theorem fault_F_db1224d92f_ok : ev_F_db1224d92f.check = true := by decide +kernel
theorem fault_F_db1224d92f_holds : ev_F_db1224d92f.Holds := Evidence.check_sound fault_F_db1224d92f_ok

/-- repealedLaw in LEY-32069 Art. 100: In-force article cites TUO anterior de la Ley Nº 27444 (D.S. Nº 004-2019-JUS, derogado) (repealed by DS-006-2026-JUS) -/
def ev_F_59c3d0fe93 : Evidence := Evidence.repealedLaw law_DS_004_2019_JUS "100.3. Las infracciones establecidas en el presente artículo prescriben, a los cuatro años de cometidas, en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento " "Administrativo General, aprobado mediante Decreto Supremo 004-2019-JUS." "" "100.3. Las infracciones establecidas en el presente artículo prescriben, a los cuatro años de cometidas, en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento Administrativo General, aprobado mediante Decreto Supremo 004-2019-JUS."
theorem fault_F_59c3d0fe93_ok : ev_F_59c3d0fe93.check = true := by decide +kernel
theorem fault_F_59c3d0fe93_holds : ev_F_59c3d0fe93.Holds := Evidence.check_sound fault_F_59c3d0fe93_ok

/-- unbalancedDelims in DS-133-2013-EF Art. 33: Unbalanced parentheses in Art. 33 of DS-133-2013-EF -/
def ev_F_3cf4340947 : Evidence := Evidence.unbalancedDelims "(El segundo párrafo fue derogado por el Artículo 14 del Decreto Legislativo Nº 953, publicado el 5 de febrero de 2004."
theorem fault_F_3cf4340947_ok : ev_F_3cf4340947.check = true := by decide +kernel
theorem fault_F_3cf4340947_holds : ev_F_3cf4340947.Holds := Evidence.check_sound fault_F_3cf4340947_ok

/-- unbalancedDelims in LEY-27446 Art. 14: Unbalanced parentheses in Art. 14 of LEY-27446 -/
def ev_F_18cc9323fd : Evidence := Evidence.unbalancedDelims "c ) Que la autoridad competente efectúe la consulta formal durante la etapa de revisión, sólo en los casos de los estudios de impacto ambiental detallados y semidetallados. Estos estudios se pondrán a disposición del público, para observaciones y comentarios, en la sede regional del sector respectivo."
theorem fault_F_18cc9323fd_ok : ev_F_18cc9323fd.check = true := by decide +kernel
theorem fault_F_18cc9323fd_holds : ev_F_18cc9323fd.Holds := Evidence.check_sound fault_F_18cc9323fd_ok

/-- unbalancedDelims in LEY-27867 Art. 10: Unbalanced parentheses in Art. 10 of LEY-27867 -/
def ev_F_a71af7f7fd : Evidence := Evidence.unbalancedDelims "I) Promover la modernización de la pequeña y mediana empresa regional, articuladas con las tareas de educación, empleo y a la actualización e innovación tecnológica."
theorem fault_F_a71af7f7fd_ok : ev_F_a71af7f7fd.check = true := by decide +kernel
theorem fault_F_a71af7f7fd_holds : ev_F_a71af7f7fd.Holds := Evidence.check_sound fault_F_a71af7f7fd_ok

/-- unbalancedDelims in OR-UCAYALI-H1458887 Art. 1: Unbalanced parentheses in Art. 1 of OR-UCAYALI-H1458887 -/
def ev_F_65d443937b : Evidence := Evidence.unbalancedDelims "Nivel nacional (secto-"
theorem fault_F_65d443937b_ok : ev_F_65d443937b.check = true := by decide +kernel
theorem fault_F_65d443937b_holds : ev_F_65d443937b.Holds := Evidence.check_sound fault_F_65d443937b_ok

end PeLaw.Faults.F02
