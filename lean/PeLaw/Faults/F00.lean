import PeLaw.Kernel
import PeLaw.Data.D00
import PeLaw.Data.D01
import PeLaw.Data.D02
import PeLaw.Data.D03
import PeLaw.Data.D04
import PeLaw.Data.D05
import PeLaw.Data.D06
import PeLaw.Data.D07

namespace PeLaw.Faults.F00
open PeLaw
open PeLaw.Data.D00
open PeLaw.Data.D01
open PeLaw.Data.D02
open PeLaw.Data.D03
open PeLaw.Data.D04
open PeLaw.Data.D05
open PeLaw.Data.D06
open PeLaw.Data.D07

/-- duplicateArt in DL-295 Art. 659: Duplicate article designation '659' (2 occurrences) in DL-295 -/
def ev_F_81ca1846bc : Evidence := Evidence.duplicateArt law_DL_295 "659"
theorem fault_F_81ca1846bc_ok : ev_F_81ca1846bc.check = true := by decide +kernel
theorem fault_F_81ca1846bc_holds : ev_F_81ca1846bc.Holds := Evidence.check_sound fault_F_81ca1846bc_ok

/-- duplicateArt in DL-635 Art. 199: Duplicate article designation '199' (3 occurrences) in DL-635 -/
def ev_F_6b907ccb3d : Evidence := Evidence.duplicateArt law_DL_635 "199"
theorem fault_F_6b907ccb3d_ok : ev_F_6b907ccb3d.check = true := by decide +kernel
theorem fault_F_6b907ccb3d_holds : ev_F_6b907ccb3d.Holds := Evidence.check_sound fault_F_6b907ccb3d_ok

/-- duplicateArt in DL-635 Art. 223: Duplicate article designation '223' (2 occurrences) in DL-635 -/
def ev_F_258c213f4f : Evidence := Evidence.duplicateArt law_DL_635 "223"
theorem fault_F_258c213f4f_ok : ev_F_258c213f4f.check = true := by decide +kernel
theorem fault_F_258c213f4f_holds : ev_F_258c213f4f.Holds := Evidence.check_sound fault_F_258c213f4f_ok

/-- duplicateArt in DL-635 Art. 296-A: Duplicate article designation '296-A' (2 occurrences) in DL-635 -/
def ev_F_f8370dcf3e : Evidence := Evidence.duplicateArt law_DL_635 "296-A"
theorem fault_F_f8370dcf3e_ok : ev_F_f8370dcf3e.check = true := by decide +kernel
theorem fault_F_f8370dcf3e_holds : ev_F_f8370dcf3e.Holds := Evidence.check_sound fault_F_f8370dcf3e_ok

/-- duplicateArt in DL-635 Art. 320: Duplicate article designation '320' (2 occurrences) in DL-635 -/
def ev_F_62be2f68d6 : Evidence := Evidence.duplicateArt law_DL_635 "320"
theorem fault_F_62be2f68d6_ok : ev_F_62be2f68d6.check = true := by decide +kernel
theorem fault_F_62be2f68d6_holds : ev_F_62be2f68d6.Holds := Evidence.check_sound fault_F_62be2f68d6_ok

/-- duplicateArt in DS-133-2013-EF Art. 1: Duplicate article designation '1' (2 occurrences) in DS-133-2013-EF -/
def ev_F_5018ed0c90 : Evidence := Evidence.duplicateArt law_DS_133_2013_EF "1"
theorem fault_F_5018ed0c90_ok : ev_F_5018ed0c90.check = true := by decide +kernel
theorem fault_F_5018ed0c90_holds : ev_F_5018ed0c90.Holds := Evidence.check_sound fault_F_5018ed0c90_ok

/-- duplicateArt in OR-MOQUEGUA-H1458164 Art. 2: Duplicate article designation '2' (2 occurrences) in OR-MOQUEGUA-H1458164 -/
def ev_F_2751e7ade1 : Evidence := Evidence.duplicateArt law_OR_MOQUEGUA_H1458164 "2"
theorem fault_F_2751e7ade1_ok : ev_F_2751e7ade1.check = true := by decide +kernel
theorem fault_F_2751e7ade1_holds : ev_F_2751e7ade1.Holds := Evidence.check_sound fault_F_2751e7ade1_ok

/-- skippedArt in DL-635 Art. 317: Skipped article number 318 between Art. 317 and Art. 319 in DL-635 -/
def ev_F_fb9de31d6c : Evidence := Evidence.skippedArt law_DL_635 329 331 "317" "319" "318"
theorem fault_F_fb9de31d6c_ok : ev_F_fb9de31d6c.check = true := by decide +kernel
theorem fault_F_fb9de31d6c_holds : ev_F_fb9de31d6c.Holds := Evidence.check_sound fault_F_fb9de31d6c_ok

/-- skippedArt in LEY-26702 Art. 178: Skipped article number 179 between Art. 178 and Art. 180 in LEY-26702 -/
def ev_F_17de637298 : Evidence := Evidence.skippedArt law_LEY_26702 181 182 "178" "180" "179"
theorem fault_F_17de637298_ok : ev_F_17de637298.check = true := by decide +kernel
theorem fault_F_17de637298_holds : ev_F_17de637298.Holds := Evidence.check_sound fault_F_17de637298_ok

/-- skippedArt in LEY-27809 Art. 34: Skipped article number 35 between Art. 34 and Art. 36 in LEY-27809 -/
def ev_F_843c5184e0 : Evidence := Evidence.skippedArt law_LEY_27809 43 44 "34" "36" "35"
theorem fault_F_843c5184e0_ok : ev_F_843c5184e0.check = true := by decide +kernel
theorem fault_F_843c5184e0_holds : ev_F_843c5184e0.Holds := Evidence.check_sound fault_F_843c5184e0_ok

/-- staleAgency in DS-021-2019-JUS Art. 29: Obsolete institution 'Organismo Supervisor de las Contrataciones del Estado' cited in live Art. 29 of DS-021-2019-JUS. Reemplazado por el OECE bajo la Ley N.° 32069 (vigente desde 2025) -/
def ev_F_6dd7a0cb61 : Evidence := Evidence.staleAgency "tículo 29.- Información que debe publicar el " "Organismo Supervisor de las Contrataciones del Estado" " (OSCE)" "tículo 29.- Información que debe publicar el Organismo Supervisor de las Contrataciones del Estado (OSCE)" "Ar" "" "Artículo 29.- Información que debe publicar el Organismo Supervisor de las Contrataciones del Estado (OSCE)"
theorem fault_F_6dd7a0cb61_ok : ev_F_6dd7a0cb61.check = true := by decide +kernel
theorem fault_F_6dd7a0cb61_holds : ev_F_6dd7a0cb61.Holds := Evidence.check_sound fault_F_6dd7a0cb61_ok

/-- staleAgency in LEY-26497 Art. 14: Obsolete institution 'Consejo Nacional de la Magistratura' cited in live Art. 14 of LEY-26497. Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019) -/
def ev_F_ffde178de2 : Evidence := Evidence.staleAgency "Artículo 14.- Corresponde al " "Consejo Nacional de la Magistratura" " declarar la vacancia del cargo de Jefe del R" "Artículo 14.- Corresponde al Consejo Nacional de la Magistratura declarar la vacancia del cargo de Jefe del R" "" "egistro Nacional de Identificación y Estado Civil. En los casos previstos en los incisos a) y b), del artículo anterior, declarará la vacancia dentro de los cinco (5) días de producidos. En los casos restantes, la declaración de vacancia se hará dentro del término de treinta (30) días." "Artículo 14.- Corresponde al Consejo Nacional de la Magistratura declarar la vacancia del cargo de Jefe del Registro Nacional de Identificación y Estado Civil. En los casos previstos en los incisos a) y b), del artículo anterior, declarará la vacancia dentro de los cinco (5) días de producidos. En los casos restantes, la declaración de vacancia se hará dentro del término de treinta (30) días."
theorem fault_F_ffde178de2_ok : ev_F_ffde178de2.check = true := by decide +kernel
theorem fault_F_ffde178de2_holds : ev_F_ffde178de2.Holds := Evidence.check_sound fault_F_ffde178de2_ok

/-- staleAgency in LEY-26887 Art. 253: Obsolete institution 'CONASEV' cited in live Art. 253 of LEY-26887. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_b1d14398fa : Evidence := Evidence.staleAgency "Artículo 253.- Control de " "CONASEV" "" "Artículo 253.- Control de CONASEV" "" "" "Artículo 253.- Control de CONASEV"
theorem fault_F_b1d14398fa_ok : ev_F_b1d14398fa.check = true := by decide +kernel
theorem fault_F_b1d14398fa_holds : ev_F_b1d14398fa.Holds := Evidence.check_sound fault_F_b1d14398fa_ok

/-- staleAgency in LEY-27287 Art. 264: Obsolete institution 'CONASEV' cited in live Art. 264 of LEY-27287. Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011) -/
def ev_F_1c794c0b53 : Evidence := Evidence.staleAgency "264.3 La " "CONASEV" " podrá inscribir la emisión de Obligaciones d" "264.3 La CONASEV podrá inscribir la emisión de Obligaciones d" "" "istintas a Bonos y Papeles Comerciales, quedando autorizada para ello y para fijar sus condiciones y formalidades que deben ser observadas en su emisión, negociación, redención y rescate; así como para exceptuarlas de dichas condiciones." "264.3 La CONASEV podrá inscribir la emisión de Obligaciones distintas a Bonos y Papeles Comerciales, quedando autorizada para ello y para fijar sus condiciones y formalidades que deben ser observadas en su emisión, negociación, redención y rescate; así como para exceptuarlas de dichas condiciones."
theorem fault_F_1c794c0b53_ok : ev_F_1c794c0b53.check = true := by decide +kernel
theorem fault_F_1c794c0b53_holds : ev_F_1c794c0b53.Holds := Evidence.check_sound fault_F_1c794c0b53_ok

/-- staleAgency in LEY-27337 Art. 26: Obsolete institution 'PROMUDEH' cited in live Art. 26 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_aa2d66b4c6 : Evidence := Evidence.staleAgency "omoción de la Mujer y del Desarrollo Humano (" "PROMUDEH" ") promoverá, en los medios de comunicación ma" "omoción de la Mujer y del Desarrollo Humano (PROMUDEH) promoverá, en los medios de comunicación ma" "El Ministerio de Pr" "sivos, espacios destinados a la difusión de los derechos del niño y el adolescente. Para estos fines, podrá suscribir convenios de cooperación." "El Ministerio de Promoción de la Mujer y del Desarrollo Humano (PROMUDEH) promoverá, en los medios de comunicación masivos, espacios destinados a la difusión de los derechos del niño y el adolescente. Para estos fines, podrá suscribir convenios de cooperación."
theorem fault_F_aa2d66b4c6_ok : ev_F_aa2d66b4c6.check = true := by decide +kernel
theorem fault_F_aa2d66b4c6_holds : ev_F_aa2d66b4c6.Holds := Evidence.check_sound fault_F_aa2d66b4c6_ok

/-- staleAgency in LEY-27337 Art. 35: Obsolete institution 'PROMUDEH' cited in live Art. 35 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_4a05b85b46 : Evidence := Evidence.staleAgency "El " "PROMUDEH" " desarrollará programas especiales para los n" "El PROMUDEH desarrollará programas especiales para los n" "" "iños y adolescentes que presenten características peculiares propias de su persona o derivadas de una circunstancia social." "El PROMUDEH desarrollará programas especiales para los niños y adolescentes que presenten características peculiares propias de su persona o derivadas de una circunstancia social."
theorem fault_F_4a05b85b46_ok : ev_F_4a05b85b46.check = true := by decide +kernel
theorem fault_F_4a05b85b46_holds : ev_F_4a05b85b46.Holds := Evidence.check_sound fault_F_4a05b85b46_ok

/-- staleAgency in LEY-27337 Art. 70: Obsolete institution 'PROMUDEH' cited in live Art. 70 of LEY-27337. Renombrado MIMDES (2002) y luego MIMP (2012) -/
def ev_F_b8c528ea22 : Evidence := Evidence.staleAgency "Es competencia y responsabilidad del " "PROMUDEH" ", de la Defensoría del Niño y Adolescente y d" "Es competencia y responsabilidad del PROMUDEH, de la Defensoría del Niño y Adolescente y d" "" "e los Gobiernos Locales, vigilar el cumplimiento y aplicar las sanciones administrativas de su competencia cuando se encuentren amenazados o vulnerados los derechos de los niños y adolescentes." "Es competencia y responsabilidad del PROMUDEH, de la Defensoría del Niño y Adolescente y de los Gobiernos Locales, vigilar el cumplimiento y aplicar las sanciones administrativas de su competencia cuando se encuentren amenazados o vulnerados los derechos de los niños y adolescentes."
theorem fault_F_b8c528ea22_ok : ev_F_b8c528ea22.check = true := by decide +kernel
theorem fault_F_b8c528ea22_holds : ev_F_b8c528ea22.Holds := Evidence.check_sound fault_F_b8c528ea22_ok

/-- staleAgency in LEY-28611 Art. 56: Obsolete institution 'CONAM' cited in live Art. 56 of LEY-28611. Absorbido por el Ministerio del Ambiente - MINAM (D.L. N.° 1013, 2008) -/
def ev_F_f641603fae : Evidence := Evidence.staleAgency "El Consejo Nacional del Ambiente - " "CONAM" " es la Autoridad Ambiental Nacional y ente re" "El Consejo Nacional del Ambiente - CONAM es la Autoridad Ambiental Nacional y ente re" "" "ctor del Sistema Nacional de Gestión Ambiental. Sus funciones y atribuciones específicas se establecen por ley y se desarrollan en su Reglamento de Organización y Funciones." "El Consejo Nacional del Ambiente - CONAM es la Autoridad Ambiental Nacional y ente rector del Sistema Nacional de Gestión Ambiental. Sus funciones y atribuciones específicas se establecen por ley y se desarrollan en su Reglamento de Organización y Funciones."
theorem fault_F_f641603fae_ok : ev_F_f641603fae.check = true := by decide +kernel
theorem fault_F_f641603fae_holds : ev_F_f641603fae.Holds := Evidence.check_sound fault_F_f641603fae_ok

/-- missingArt in DL-635 Art. 57: Cites Art. 389 of DL-635, which does not exist in DL-635 -/
def ev_F_30002ad48f : Evidence := Evidence.missingArt law_DL_635 "389" "suspensión de la ejecución de la pena es inaplicable a los funcionarios o servidores públicos condenados por cualquiera de los delitos dolosos previstos en los " "artículos 384, 387, segundo párrafo del artículo 389, 395, 396, 399 y 401 del Código, así como para las personas condenadas por" " los delitos de agresiones en contra de las mujeres o integrantes del grupo familiar (artículo 122-B), por el delito de lesiones leves previstas en los literales" "suspensión de la ejecución de la pena es inaplicable a los funcionarios o servidores públicos condenados por cualquiera de los delitos dolosos previstos en los artículos 384, 387, segundo párrafo del artículo 389, 395, 396, 399 y 401 del Código, así como para las personas condenadas por los delitos de agresiones en contra de las mujeres o integrantes del grupo familiar (artículo 122-B), por el delito de lesiones leves previstas en los literales"
theorem fault_F_30002ad48f_ok : ev_F_30002ad48f.check = true := by decide +kernel
theorem fault_F_30002ad48f_holds : ev_F_30002ad48f.Holds := Evidence.check_sound fault_F_30002ad48f_ok

/-- missingArt in DS-021-2019-JUS Art. 4: Cites Art. 377 of DL-635, which does not exist in DL-635 -/
def ev_F_ab69560dee : Evidence := Evidence.missingArt law_DL_635 "377" "Los funcionarios o servidores públicos que incumplieran con las disposiciones a que se refiere esta Ley serán sancionados por la comisión de una falta grave, pudiendo ser incluso denunciados penalmente por la comisión de delito de Abuso " "de Autoridad a que hace referencia el artículo 377 del Código Penal.\nEl cumplimiento de esta disposición no podrá dar lugar a" " represalias contra los funcionarios responsables de entregar la información solicitada." "Los funcionarios o servidores públicos que incumplieran con las disposiciones a que se refiere esta Ley serán sancionados por la comisión de una falta grave, pudiendo ser incluso denunciados penalmente por la comisión de delito de Abuso de Autoridad a que hace referencia el artículo 377 del Código Penal.\nEl cumplimiento de esta disposición no podrá dar lugar a represalias contra los funcionarios responsables de entregar la información solicitada."
theorem fault_F_ab69560dee_ok : ev_F_ab69560dee.check = true := by decide +kernel
theorem fault_F_ab69560dee_holds : ev_F_ab69560dee.Holds := Evidence.check_sound fault_F_ab69560dee_ok

/-- missingArt in LEY-27287 Art. 255: Cites Art. 285 of LEY-27287, which does not exist in LEY-27287 -/
def ev_F_0896fed234 : Evidence := Evidence.missingArt law_LEY_27287 "285" "representar derechos o índices referidos a otros valores mobiliarios e instrumentos financieros, o la combinación de los derechos antes señalados o los que la ley permita " "y/o los que las autoridades señaladas en el Artículo 285 determinen y autoricen.\n255.6 Los valores mobiliarios constituyen títulos ejecutivos" " conforme a la ley procesal, sin que se requiera de su protesto para el ejercicio de las acciones derivadas de ellos." "representar derechos o índices referidos a otros valores mobiliarios e instrumentos financieros, o la combinación de los derechos antes señalados o los que la ley permita y/o los que las autoridades señaladas en el Artículo 285 determinen y autoricen.\n255.6 Los valores mobiliarios constituyen títulos ejecutivos conforme a la ley procesal, sin que se requiera de su protesto para el ejercicio de las acciones derivadas de ellos."
theorem fault_F_0896fed234_ok : ev_F_0896fed234.check = true := by decide +kernel
theorem fault_F_0896fed234_holds : ev_F_0896fed234.Holds := Evidence.check_sound fault_F_0896fed234_ok

/-- repealedArt in DL-295 Art. 549: Cites Art. 580 of DL-295, which is repealed in SPIJ -/
def ev_F_6fe3ed81eb : Evidence := Evidence.repealedArt law_DL_295 596 "580" "4.- Por cesar la incapacidad " "del padre o de la madre en el caso del artículo 580.\n5.- Por ingresar el menor bajo la patria potestad." "" "4.- Por cesar la incapacidad del padre o de la madre en el caso del artículo 580.\n5.- Por ingresar el menor bajo la patria potestad."
theorem fault_F_6fe3ed81eb_ok : ev_F_6fe3ed81eb.check = true := by decide +kernel
theorem fault_F_6fe3ed81eb_holds : ev_F_6fe3ed81eb.Holds := Evidence.check_sound fault_F_6fe3ed81eb_ok

/-- repealedArt in LEY-26702 Art. 333: Relative 'el artículo anterior' points to Art. 332 of LEY-26702, which is repealed -/
def ev_F_852e543c3f : Evidence := Evidence.repealedArt law_LEY_26702 335 "332" "No están " "incluidos en los plazos referidos en el artículo anterior, aquellos casos regulados por leyes" " específicas nacionales o convenios internacionales, los que así se estipule en la respectiva póliza tales como las indemnizaciones por siniestros ocasionados exclusivamente por robo o hurto de automóviles, aquellos donde se haya iniciado un proceso arbitral, y aquellos donde se haya iniciado un proceso judicial en que no sea parte la compañía de seguros." "No están incluidos en los plazos referidos en el artículo anterior, aquellos casos regulados por leyes específicas nacionales o convenios internacionales, los que así se estipule en la respectiva póliza tales como las indemnizaciones por siniestros ocasionados exclusivamente por robo o hurto de automóviles, aquellos donde se haya iniciado un proceso arbitral, y aquellos donde se haya iniciado un proceso judicial en que no sea parte la compañía de seguros."
theorem fault_F_852e543c3f_ok : ev_F_852e543c3f.check = true := by decide +kernel
theorem fault_F_852e543c3f_holds : ev_F_852e543c3f.Holds := Evidence.check_sound fault_F_852e543c3f_ok

/-- repealedLaw in DS-021-2019-JUS Art. 11: In-force article cites TUO anterior de la Ley Nº 27444 (D.S. Nº 004-2019-JUS, derogado) (repealed by DS-006-2026-JUS) -/
def ev_F_ba8b2f07e8 : Evidence := Evidence.repealedLaw law_DS_004_2019_JUS "e) En los casos señalados en los literales c) y d) del presente artículo, el solicitante en un plazo no mayor de quince (15) días calendario puede interponer el recurso de apelación ante el Tribunal, asimismo en caso se haya presentado ante la entidad que emitió el acto impugnado, ésta debe elevarlo al Tribunal conforme lo establecido en el Texto Único Ordenado de " "la Ley Nº 27444, aprobado mediante Decreto Supremo Nº 004-2019-JUS. El Tribunal de Transparencia y Acceso" " a la Información Pública resuelve dicho recurso en el plazo máximo de diez (10) días hábiles, bajo responsabilidad." "e) En los casos señalados en los literales c) y d) del presente artículo, el solicitante en un plazo no mayor de quince (15) días calendario puede interponer el recurso de apelación ante el Tribunal, asimismo en caso se haya presentado ante la entidad que emitió el acto impugnado, ésta debe elevarlo al Tribunal conforme lo establecido en el Texto Único Ordenado de la Ley Nº 27444, aprobado mediante Decreto Supremo Nº 004-2019-JUS. El Tribunal de Transparencia y Acceso a la Información Pública resuelve dicho recurso en el plazo máximo de diez (10) días hábiles, bajo responsabilidad."
theorem fault_F_ba8b2f07e8_ok : ev_F_ba8b2f07e8.check = true := by decide +kernel
theorem fault_F_ba8b2f07e8_holds : ev_F_ba8b2f07e8.Holds := Evidence.check_sound fault_F_ba8b2f07e8_ok

/-- unbalancedDelims in DS-003-97-TR Art. 111: Unbalanced parentheses in Art. 111 of DS-003-97-TR -/
def ev_F_92c7e0db7b : Evidence := Evidence.unbalancedDelims "C) Asistencia técnico-productiva;"
theorem fault_F_92c7e0db7b_ok : ev_F_92c7e0db7b.check = true := by decide +kernel
theorem fault_F_92c7e0db7b_holds : ev_F_92c7e0db7b.Holds := Evidence.check_sound fault_F_92c7e0db7b_ok

/-- unbalancedDelims in LEY-26821 Art. 13: Unbalanced parentheses in Art. 13 of LEY-26821 -/
def ev_F_eb700fe167 : Evidence := Evidence.unbalancedDelims "declaración de caducidad del derecho de aprovechamiento en contratos de concesión forestal con fines maderables)"
theorem fault_F_eb700fe167_ok : ev_F_eb700fe167.check = true := by decide +kernel
theorem fault_F_eb700fe167_holds : ev_F_eb700fe167.Holds := Evidence.check_sound fault_F_eb700fe167_ok

/-- unbalancedDelims in LEY-27785 Art. 42: Unbalanced parentheses in Art. 42 of LEY-27785 -/
def ev_F_6569b060dd : Evidence := Evidence.unbalancedDelims "I) La pérdida temporal o definitiva de la condición de hábil de la Sociedad de Auditoría o de alguno de los socios, en el Colegio de Contadores Públicos y otros Organismos conexos a labores de auditoría en los que se encuentren inscritos."
theorem fault_F_6569b060dd_ok : ev_F_6569b060dd.check = true := by decide +kernel
theorem fault_F_6569b060dd_holds : ev_F_6569b060dd.Holds := Evidence.check_sound fault_F_6569b060dd_ok

/-- unbalancedDelims in LEY-27867 Art. 63: Unbalanced parentheses in Art. 63 of LEY-27867 -/
def ev_F_a41cfaad69 : Evidence := Evidence.unbalancedDelims "I) Declarar eventos de interés turístico regional."
theorem fault_F_a41cfaad69_ok : ev_F_a41cfaad69.check = true := by decide +kernel
theorem fault_F_a41cfaad69_holds : ev_F_a41cfaad69.Holds := Evidence.check_sound fault_F_a41cfaad69_ok

end PeLaw.Faults.F00
