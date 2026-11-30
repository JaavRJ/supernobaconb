/** Vistazo del Acto I de «superlibro 2» (nombre clave). Texto de trabajo: puede cambiar antes de publicarse. */
export type SuperlibroBlock =
  | { t: "p"; text: string }
  | { t: "break" }
  | { t: "capsule"; text: string };

export interface SuperlibroChapter {
  number: number;
  title: string;
  blocks: SuperlibroBlock[];
}

export const superlibro = {
  codeName: "superlibro 2",
  act: "Acto I — Emisor",
  chapters: [
    { number: 1, title: "NOBA 40.6 FM", blocks: [
      {
        "t": "p",
        "text": "Y eso fue Fracaso de Candelabro. Canción de la banda chilena Candelabro que la ha estado rompiendo estos últimos meses en todas las plataformas, con un mensaje muy fuerte y con una gran audiencia."
      },
      {
        "t": "p",
        "text": "Es fácil decirles hoy en día que cualquier canción contiene un gran mensaje, pero vamos a ser sinceros gente, este grupo trae un discurso muy bueno y aunque la tengamos que cortar para ponerla en radio sigue siendo una gran obra."
      },
      {
        "t": "p",
        "text": "Son las once con cuarenta. Están sintonizando NOBA 40.6, la radio brillante. Noche de viernes. Espero que ya hayan cenado y, si apenas va a empezar su jornada laboral, les deseó suerte. Les mandamos todo nuestro apoyo de parte del equipo."
      },
      {
        "t": "p",
        "text": "Los dejo con nuestra sección nocturna de música sin interrupciones hasta las cinco de la madrugada, con grandes éxitos y una que otra elección personal. Nos vemos mañana, descansen y recuerden que mañana será mejor que hoy."
      },
      {
        "t": "p",
        "text": "La canción que seguía programada comenzó a reproducirse en los monitores. Una guitarra distorsionada llenó la cabina, seguida de una batería que parecía demasiado fuerte para la hora que era. El indicador de audio continuó moviéndose en la consola, confirmando que todo estaba en orden."
      },
      {
        "t": "p",
        "text": "Se quitó los audífonos y los dejó sobre la mesa, procurando no enredar el cable con el resto de los controles. Después revisó la lista de reproducción. Cinco horas de música, comerciales intercalados y una selección personal que había preparado durante la semana. No tendría que volver a tocar nada hasta la mañana."
      },
      {
        "t": "p",
        "text": "Apagó la luz principal del estudio. La cabina quedó iluminada únicamente por los pequeños indicadores de los equipos y el resplandor azulado de las pantallas. Desde fuera, el cristal que separaba el estudio del pasillo devolvía un reflejo, una figura cansada que se acomodaba la chaqueta mientras revisaba que no hubiera olvidado las llaves."
      },
      {
        "t": "p",
        "text": "NOBA FM ocupaba una parte de un edificio de más de 50 años en el hemisferio de la ciudad, situada en lo que eran unas oficinas de telecomunicaciones, que fue cerrado a finales de los noventa cuando la crisis económica terminó por llevarse consigo a buena parte de las empresas que todavía intentaban mantenerlo en funcionamiento."
      },
      {
        "t": "p",
        "text": "El edificio había quedado abandonado durante más de dos décadas hasta que un joven Mariano Palomar con el sueño de recrear la atmósfera ochentera de la radio decidió renunciar a su trabajo para fundar su propia estación. EL mismo se encargó de la remodelación, de contactar a los dueños originales del recinto, de contratar al equipo necesario para las reparaciones de la antena de más de veinte metros con la que contaba, y todo para poder siquiera conseguir los permisos necesarios para que fuera aprobada su marca, ni hablar de los varios pagos que tuvo que realizar para esquivar la burocracia a la cual nunca entendió."
      },
      {
        "t": "p",
        "text": "En aquel entonces no había imaginado que terminaría pasando cinco años de su vida ahí dentro."
      },
      {
        "t": "p",
        "text": "Llegó al descanso de las escaleras y se detuvo para buscar las llaves en el bolsillo de su chaqueta. El edificio tenía dos salidas, aunque una permanecía clausurada desde antes de que él llegara. La otra daba directamente a una calle secundaria de la ciudad, donde a esa hora apenas circulaban algunos vehículos. La ciudad había crecido en torno al edificio. Al principio, ese estrecho callejón conectaba con pequeñas casas habitadas por migrantes de otros estados. Con el tiempo, aquellas familias lograron progresar y mudarse, lo que llevó a que muchas de estas viviendas se convirtieran en multifamiliares ocupados por una nueva generación."
      },
      {
        "t": "p",
        "text": "Su proyecto terminó siendo adquirido por una empresa nacional de marketing, obligándolo a reproducir ciertos comerciales. En su mayoría, estos promocionan actividades de dudosa ética, como las apuestas deportivas; pero mientras él pueda seguir siendo el locutor de la estación, no tiene ningún problema."
      },
      {
        "t": "p",
        "text": "El mayor logro de la emisora fue tener como invitada a una cantante emergente que hoy en día figura en el Top 10 de México en varias plataformas de streaming. Evidentemente, estas plataformas han reducido su alcance como radio, por lo que les tiene un gran desprecio al considerar que han automatizado el proceso de fabricar éxitos."
      },
      {
        "t": "p",
        "text": "Semanas atrás, su estación se vio envuelta en una invasiva campaña publicitaria para promocionar un evento deportivo local; las calles estaban atiborradas de vallas y anuncios de esquina a esquina. Sería falso afirmar que él estaba de acuerdo. El evento era patrocinado por una empresa extranjera responsable de una ola de despidos masivos el año anterior. Mariano recordaba bien haber hablado de ello en su cápsula de escucha social, un espacio dedicado a dar voz a las problemáticas de sus oyentes. Aquella vez, entrevistó a un trabajador que había sido despedido con una liquidación injusta y que, en consecuencia, había demandado a la corporación. Durante esa misma cápsula, Mariano criticó fuertemente a la compañía, lo que le valió una reprimenda telefónica por faltar a su contrato con sus «dueños». Desde entonces, limita sus comentarios durante las conversaciones con su audiencia."
      },
      {
        "t": "p",
        "text": "Por eso había aceptado una de las oportunidades más importantes que le habían ofrecido desde la adquisición de NOBA."
      },
      {
        "t": "p",
        "text": "Una noche tendría como invitado a un artista mexicano que estaba apareciendo constantemente en medios y que tenía una cantidad considerable de seguidores. La intención de la estación era aprovechar su presencia para atraer audiencia al programa."
      },
      {
        "t": "p",
        "text": "Mariano quería hacer algo distinto. Quería que los seguidores del artista se quedaran por la conversación."
      },
      {
        "t": "p",
        "text": "El artista llegó tarde. Y llegó completamente borracho."
      },
      {
        "t": "p",
        "text": "Al principio Mariano intentó continuar con el programa como si nada, pero era imposible. El equipo insistía en que no había ningún problema, que el artista podía hablar, que solamente necesitaba unos minutos."
      },
      {
        "t": "p",
        "text": "Mariano no estaba de acuerdo. Le molestaba la falta de profesionalismo y, sobre todo, la facilidad con la que todos parecían dispuestos a fingir que aquello era normal. Se lo hizo saber. La respuesta de la gente que acompañaba al artista no fue precisamente cordial. La situación escaló hasta que alguien le hizo saber a Mariano que podía meterse en problemas si continuaba insistiendo."
      },
      {
        "t": "p",
        "text": "Entonces decidió hacerlo al aire."
      },
      {
        "t": "p",
        "text": "Le preguntó directamente si realmente creía que los valores que representaba eran correctos para su audiencia. El cantante lo miró durante unos segundos."
      },
      {
        "t": "p",
        "text": "Después respondió:"
      },
      {
        "t": "p",
        "text": "—A mí qué me importa."
      },
      {
        "t": "p",
        "text": "Todavía le dolían las rodillas por tan fuerte que las choco por el enojo. La recordaba aun con rabia, aunque no fue particularmente insultante ni había sido una gran confrontación, la recordaba porque después de aquello había entendido que muchas personas realmente no se interesan por lo que se dice o hace, viven en su propio mundo. Un propio mundo fuera de muchas normas que para él no eran negociables."
      },
      {
        "t": "break"
      },
      {
        "t": "capsule",
        "text": "[CÁPSULA DE AUDIO 06/01 — 22:47 h]"
      },
      {
        "t": "break"
      },
      {
        "t": "p",
        "text": "«Los primeros versos de la canción Fracaso, de Candelabro, provienen de un poema del escritor chileno Armando Uribe Arce, incluido en su libro ‘Las brujas de uniforme’, publicado en 1998."
      },
      {
        "t": "p",
        "text": "Hoy en día, encontrar un ejemplar nuevo es casi imposible. He estado buscándolo en algunas librerías locales aquí, en México, pero los ejemplares que llegaron fueron pocos que seguramente muchos han terminado olvidados en alguna casa, entre las pertenencias de alguien que ya falleció."
      },
      {
        "t": "p",
        "text": "Por fortuna, todavía es posible acercarse a la obra a través de su transcripción digital. También pueden encontrarse en YouTube algunas entrevistas en las que el propio Uribe recita fragmentos de sus poemas.»"
      }
    ] },
    { number: 2, title: "Tampoco soy tan alto", blocks: [
      {
        "t": "p",
        "text": "«Siendo francos, ¿cuántas veces te has parado y le has reclamado a alguien que está usando el asiento reservado del metro?"
      },
      {
        "t": "p",
        "text": "Pues, como tal, solo una vez me atreví a hacerlo, pero lo hice."
      },
      {
        "t": "p",
        "text": "¿Y cómo era esa persona a la que le pediste que cediera el asiento? ¿Qué características visuales tenía?"
      },
      {
        "t": "p",
        "text": "Era alguien bajita y, más allá de eso, no recuerdo nada. ¿Cómo quieres que me acuerde si lo uso a diario, Mariano? Es imposible recordar cómo se ven las personas."
      },
      {
        "t": "p",
        "text": "¿Y por qué recordaste su estatura? ...»"
      },
      {
        "t": "break"
      },
      {
        "t": "p",
        "text": "La estación estaba organizada para darle a Mariano descansos entre sus cápsulas. De las doce de la madrugada a las cinco de la mañana tenía una sección de solo música y éxitos. De las cinco con un minuto a las diez tenía su sección matutina, en la que daba unas cuantas noticias. Tenía casi cero comerciales y estaba enfocada a un público más familiar, además de acompañar a los trabajadores al comenzar su día."
      },
      {
        "t": "p",
        "text": "De las diez de la mañana a las tres de la tarde era cuando comúnmente tenía su sección de periodismo y farándula, y también cuando más interrupciones comerciales había. De las tres a las siete de la noche les permitía a sus becarios tener espacios individuales en los que podían desarrollarse libremente con radionovelas, notas o incluso promocionarse de forma gratuita."
      },
      {
        "t": "p",
        "text": "A partir de esa hora empezaba la sección que más le gustaba a Mariano: una sección de música, datos, lectura y llamadas. Todo durante esas cinco horas en las que ya era el único en la estación; él abría y cerraba su programación. Le gustaba referirse a esta sección como Palomas Mensajeras, un momento del día en el que escuchaba a los oyentes que se animaban a compartir algún pensamiento, para después escuchar lo que él tenía que decirles. Sentía que era aquello lo que realmente lo hacía funcionar."
      },
      {
        "t": "p",
        "text": "Mariano era alguien apaciguado. Había estudiado Comunicación en la UNAM, pero no logró titularse debido a que, pocos semestres después de ingresar, consiguió entrar como ayudante en la cadena de televisión más grande del país. Creía que, si lo hacía bien y lograba escabullirse entre los directores y productores, podría escalar posiciones y llegar algún día a ser conductor de un programa o, soñando en grande, tener su propio noticiero: Las noticias con Mariano Palomar. Suena interesante."
      },
      {
        "t": "p",
        "text": "Durante su larga estancia, fue vagando entre diferentes foros y jefes que nunca recordaban su nombre ni su rostro. En palabras de varios, Mariano no contaba con los atributos físicos necesarios y tampoco tenía forma de demostrar que poseyera las otras habilidades para lograr su objetivo."
      },
      {
        "t": "p",
        "text": "En sus pensamientos siempre habitaba un sentimiento pecaminoso de envidia hacía varios de sus compañeros, convencido de que a algunos les daban la corona amarilla en bandeja de plata."
      },
      {
        "t": "p",
        "text": "De estatura promedio, cabello quebradizo y lentes sin aro inferior, Palomar conservaba unas cejas firmes y unos ojos asimétricos que había aprendido a disimular. Así se presentaba cada día, lo mismo por las mañanas que por las tardes o las noches. Sus años como locutor apenas parecían haber dejado huella en su aspecto, salvo por unas cuantas canas nuevas que se habían acumulado desde su salida, tan abrupta como deshonrosa, de la televisora."
      },
      {
        "t": "p",
        "text": "«—Pues la recordaba porque es algo fácil de notar en las personas, ¿sabes? Es de esas cosas que identificas de inmediato y que, por alguna razón, se te quedan grabadas."
      },
      {
        "t": "p",
        "text": "—¿Y si hubieras dicho que solo recordabas que era negro?"
      },
      {
        "t": "p",
        "text": "—No es lo mismo."
      },
      {
        "t": "p",
        "text": "—¿Por qué no?"
      },
      {
        "t": "p",
        "text": "—Porque habría sonado racista. No lo habría dicho así. Supongo que habría buscado otra manera de describirlo, o simplemente no habría mencionado su color de piel."
      },
      {
        "t": "p",
        "text": "—Entonces, ¿el problema está en lo que recuerdas o en cómo lo dices?"
      },
      {
        "t": "p",
        "text": "—En cómo lo dices. Una cosa es recordar un detalle y otra reducir a alguien a ese detalle."
      },
      {
        "t": "p",
        "text": "—De acuerdo. Creo que mi ejemplo se alejó de lo que quería decir. Pero entonces, volvamos al tema de los asientos reservados. ¿Por qué te parece injusto que existan?"
      },
      {
        "t": "p",
        "text": "—Porque nos obligan a hacer algo que debería salir de nosotros. Preferiría que quitaran los letreros y que cada uno decidiera si cede su asiento o no. Si ves a una mujer embarazada, a alguien cargando las compras o a un abuelo con bastón, debería bastarte con darte cuenta de que necesita sentarse."
      },
      {
        "t": "p",
        "text": "—¿Y crees que la gente lo haría?"
      },
      {
        "t": "p",
        "text": "—La mayoría, sí. Al final, es solo un asiento. No creo que estemos tan cansados como para ignorar a alguien que lo necesita."
      },
      {
        "t": "p",
        "text": "—Pero acabas de decir que debería bastarnos con darnos cuenta. ¿Y si alguien no se da cuenta? ¿O si lo ve y decide que no es su problema?"
      },
      {
        "t": "p",
        "text": "—Pues habrá quienes hagan eso. No puedes esperar que todo el mundo actúe bien."
      },
      {
        "t": "p",
        "text": "—Entonces, ¿para qué quitar los letreros? Si ya hay personas que no ceden el asiento ni siquiera cuando saben que deberían hacerlo, sin una regla tendrían todavía menos motivos para levantarse."
      },
      {
        "t": "p",
        "text": "—No necesitas una señal para saber cuándo alguien necesita ayuda."
      },
      {
        "t": "p",
        "text": "—No. Pero sí parece que necesitamos una para recordar que no todos están dispuestos a ayudar."
      },
      {
        "t": "p",
        "text": "Hubo un breve silencio antes de que Mariano retomara la conversación."
      },
      {
        "t": "p",
        "text": "—Aunque hay algo que no termino de entender. Si crees que cada uno debería decidir por su cuenta, ¿por qué le reclamaste el asiento a esa persona?"
      },
      {
        "t": "p",
        "text": "—Porque no se veía intimidante."
      },
      {
        "t": "p",
        "text": "—¿Eso qué tiene que ver?"
      },
      {
        "t": "p",
        "text": "—Que no parecía una persona conflictiva. Era bajito, no parecía que fuera a ponerse agresivo ni a hacerme un escándalo. Pensé que podía decírselo y que no pasaría nada."
      },
      {
        "t": "p",
        "text": "—O sea, que no le reclamaste porque creyeras que tenías razón, sino porque pensaste que podías hacerlo sin meterte en problemas."
      },
      {
        "t": "p",
        "text": "—No dije eso."
      },
      {
        "t": "p",
        "text": "—No con esas palabras."
      },
      {
        "t": "p",
        "text": "—Bueno, también pensé que debía cederlo."
      },
      {
        "t": "p",
        "text": "—Pero si hubiera sido alguien más alto, alguien que te pareciera intimidante, ¿se lo habrías dicho?"
      },
      {
        "t": "p",
        "text": "El otro tardó un momento en responder."
      },
      {
        "t": "p",
        "text": "—No lo sé."
      },
      {
        "t": "p",
        "text": "—¿No lo sabes o no te habrías atrevido?"
      },
      {
        "t": "p",
        "text": "—Probablemente no me habría atrevido."
      },
      {
        "t": "p",
        "text": "—Entonces, no se trata solo de que quien decida qué hacer con su asiento. También importa quién tienes enfrente y lo que crees que podría hacerte."
      },
      {
        "t": "p",
        "text": "—Sí. Supongo que sí.»"
      },
      {
        "t": "break"
      },
      {
        "t": "p",
        "text": "El ser jefe y conductor le consumía tanto tiempo a Palomar que apenas tenía energía para realizar actividades fuera. Un perro y un gato eran con quienes vivía; sus relaciones existían bajo un énfasis de segundo plano, existían en su cabeza, pero si buscábamos alguna imagen real de algún junte con sus amigos debíamos regresar al menos dos años. Cerca de su rutina siempre había una ruina, cerca de cuanto caminara día con día siempre existía ese sentimiento de furia."
      },
      {
        "t": "p",
        "text": "Al principio, la llegada de los becarios le había parecido una buena señal. La estación comenzaba a hacerse un nombre entre los estudiantes y recién egresados que buscaban una oportunidad para entrar al medio. Algunos llegaban con ideas para programas que difícilmente encontrarían espacio en una cadena grande; otros apenas sabían manejar el equipo, pero todos parecían tener algo que contar. Mariano encontraba cierta satisfacción en darles un lugar. No podía ofrecerles un sueldo que compitiera con el de las grandes empresas, pero sí algo que, en su momento, a él le había faltado."
      },
      {
        "t": "p",
        "text": "Con el tiempo, los espacios de la tarde dejaron de ser una carga que debía cubrir y se convirtieron en una parte importante del funcionamiento de la estación. Mientras los becarios preparaban sus programas, Mariano podía salir a comprar algo de comer, atender asuntos personales o visitar a su familia. A veces se quedaba escuchándolos desde su oficina, con la puerta entreabierta. Le gustaba reconocer en sus errores la misma clase de entusiasmo que él había tenido cuando todavía creía que bastaba con trabajar duro para que alguien terminara por notarlo."
      },
      {
        "t": "p",
        "text": "No todos entendían lo que significaba tener acceso a una estación de radio. Para algunos era un lugar donde aprender; para otros, una credencial que podían utilizar para abrir puertas fuera de ella. Mariano prefería pensar que los primeros eran mayoría. No preguntaba demasiado por sus asuntos personales ni se detenía a comprobar qué hacían cuando terminaban sus transmisiones. Mientras cumplieran con sus horarios y no interfirieran con el trabajo de los demás, consideraba que tenían derecho a manejarse con cierta libertad."
      },
      {
        "t": "p",
        "text": "Las primeras señales fueron tan pequeñas que, por separado, no parecían tener importancia. Alguna persona desconocida esperaba en la entrada después de que terminara un programa. Un becario salía de la cabina con prisa y regresaba unos minutos después. De vez en cuando, alguien preguntaba por él sin dar demasiadas explicaciones. Mariano supuso que serían amigos, conocidos o estudiantes interesados en colaborar con la estación. En un lugar donde trabajaban jóvenes que apenas comenzaban a construir sus propias redes de contactos, no le pareció extraño que entrara y saliera gente."
      },
      {
        "t": "p",
        "text": "La situación cambió cuando empezó a notar que algunas visitas no tenían nada que ver con la radio. No preguntaban por los programas ni parecían interesados en conocer las instalaciones. Llegaban, esperaban poco y se marchaban después de hablar con el mismo becario. En más de una ocasión, Mariano alcanzó a verlos desde el pasillo, pero nunca encontró una razón suficiente para intervenir. No quería convertirse en el jefe que vigilaba cada movimiento de sus empleados ni hacer de la estación un lugar donde todos tuvieran que justificar hasta la más pequeña de sus acciones."
      },
      {
        "t": "p",
        "text": "El becario estaba utilizando las instalaciones como punto para coordinar entregas de sustancias; el problema ya había rebasado las paredes del edificio. La zona comenzaba a adquirir una reputación que poco tenía que ver con la programación de la estación."
      },
      {
        "t": "p",
        "text": "Lo peor era que no sabía desde cuándo ocurría ni cuántas personas estaban involucradas. Había confundido la libertad que quería ofrecerles con la ausencia de límites, y ahora tendría que averiguar cuánto le iba a costar ese error. Las actividades llamaron la atención de las autoridades, no porque estuvieran interesadas en acabar con este mercado, sino porque vieron una oportunidad para hacer valer su derecho de extorsión."
      },
      {
        "t": "p",
        "text": "Mariano podía presentarse como alguien atento, capaz de notar detalles. Sin embargo, cuando se trataba de mirar hacia su propio entorno, esa intuición parecía abandonarlo. Había observado las visitas, las entradas y salidas, los rostros desconocidos que se acercaban a la estación, pero nunca había reunido aquellas señales en una sola sospecha."
      },
      {
        "t": "p",
        "text": "De no haber sido por el encuentro que tuvo una noche al regresar a casa, probablemente habría seguido ignorando lo que sucedía."
      },
      {
        "t": "p",
        "text": "Un hombre lo abordó cuando Mariano caminaba de regreso. Era alto, corpulento y tenía los dientes tan amarillos que parecían haberse teñido por años. Olía a cigarro y tenía un olor rancio que Mariano percibió incluso antes de que el hombre terminara de hablarle."
      },
      {
        "t": "p",
        "text": "Llevaba uniforme, aunque el bordado con su nombre estaba cubierto con cinta adhesiva. Unos lentes deportivos negros le ocultaban los ojos y devolvían a Mariano un reflejo oscuro y deformado de su propio rostro. Se descubrió mirando hacia la calle"
      },
      {
        "t": "p",
        "text": "Le explicó que conocía lo que estaba ocurriendo en la estación. No necesitó mostrarle pruebas ni detallar cuánto sabía. Le bastó con dejar claro que, si Mariano no llegaba a un acuerdo con ellos, un acuerdo que exigía una suma considerable de dinero, bastaría con una llamada para conseguir que clausuraran el edificio. Después podrían dejarlo encerrado durante meses, quizá más, mientras él gastaba lo que no tenía intentando recuperarlo."
      },
      {
        "t": "p",
        "text": "Mariano no habría descrito aquellas palabras como convincentes. La palabra correcta era intimidante. No por la fuerza de los argumentos, sino por la seguridad con que el hombre parecía disponer de su futuro."
      },
      {
        "t": "p",
        "text": "Podía negarse y arriesgarse a perder la estación. Podía terminar con una denuncia que lo arrastrara a un proceso del que no sabía cómo salir. O podía enfrentarse a aquel hombre y descubrir, demasiado tarde, que el uniforme no era lo único que lo protegía."
      },
      {
        "t": "p",
        "text": "En su cabeza, las posibilidades se reducían a dos. O era picado por alguno de los adictos que rondaban la zona, o acababa en un hospital con una contusión provocada por el mismo policía que tenía enfrente. Ninguna le permitiría volver a casa y descansar como si nada hubiera ocurrido."
      },
      {
        "t": "p",
        "text": "Así que asintió."
      },
      {
        "t": "p",
        "text": "Esperó a que el hombre terminara de hablar y mantuvo la mirada baja hasta que lo vio cruzar la avenida. Antes de alejarse, el policía se volvió una última vez."
      },
      {
        "t": "p",
        "text": "—Y yo empezaría a pensar quién es realmente la lacra que dejaste entrar."
      },
      {
        "t": "p",
        "text": "Mariano permaneció inmóvil hasta que el hombre desapareció de su vista. La amenaza, si se le pudiera llamar de esa forma, no había sido únicamente contra él. También había sido contra la estación, contra los años que había invertido en mantenerla abierta y contra la única parte de su vida que todavía sentía que podía controlar."
      },
      {
        "t": "p",
        "text": "Al día siguiente, el mismo hombre junto a otro policía regresó para una «revisión de rutina». Entraron al edificio, recorrieron el estudio, Mariano los recibió en su oficina y, sin hacer mucho escándalo, se llevaron consigo al becario que había utilizado la estación para sus negocios y había manchado los valores."
      },
      {
        "t": "break"
      },
      {
        "t": "capsule",
        "text": "[CÁPSULA DE AUDIO 26/04 — 21:42 h]"
      },
      {
        "t": "break"
      },
      {
        "t": "p",
        "text": "«Cuando hablamos de la escena alternativa en México, siempre salen a la plática nombres que cambiaron las reglas. Y hoy vamos a escuchar a dos artistas que le abrieron la puerta a toda una nueva generación. Lo más increíble es que ambos siguen siendo muy jóvenes, pero su música ya lleva un buen rato sonando por todos lados, sumando éxitos y agotando boletos en cada escenario que pisan."
      },
      {
        "t": "p",
        "text": "Esta joya que está empezando a sonar convirtió en un clásico instantáneo la unión de dos mundos. Desde Chihuahua, Ed Maverick cargando la bandera del folk nacional, y desde Sinaloa, Bratty poniendo en alto el bedroom pop mexa. Inspirada en una serie de televisión, esta rola es el retrato perfecto de ese amor intenso y hasta un poco nocivo; de esas ganas locas de escaparte con alguien y ver cómo se solucionan las cosas en el camino."
      },
      {
        "t": "p",
        "text": "Súbanle al volumen... esto es «Ropa de Bazar», con Bratty y Ed Maverick.»"
      }
    ] },
    { number: 3, title: "Sastrería D’Rafael", blocks: [
      {
        "t": "p",
        "text": "La familia Palomar llegó a la ciudad durante la década de los sesenta. Rafael Palomar, conocido como «El Sastre» por el oficio que terminaría dándole de comer a su familia, había salido de un pueblo de Guanajuato acompañado de sus dos hijos: María, de dos años, y Gregorio, de cuatro. También viajaba con ellos su madre, una mujer que había enviudado mucho antes de aquel traslado. Rafael, por su parte, había perdido a su esposa pocos meses después del nacimiento prematuro de su hija."
      },
      {
        "t": "p",
        "text": "Su primer trabajo en la ciudad fue en una fábrica de troquelado industrial donde se fabricaban piezas para los rieles ferroviarios. La tarea que realizaba era sencilla. Colocar una lámina de metal, accionar un pedal y esperar a que la prensa descendiera para darle forma. Después, repetir el movimiento. Una vez. Otra vez. Durante horas. Los dedos vuelan, y los seguros pedalean."
      },
      {
        "t": "p",
        "text": "Rafael perdió la mitad del dedo índice en uno de aquellos movimientos."
      },
      {
        "t": "p",
        "text": "El señor Palomar no encontró un nuevo trabajo en el cual su pequeño detalle no fuera un inconveniente. Trabajo de diablero, conserje y reparador de autobuses, ninguno dándole una estabilidad económica como para poder mantener a dos hijos, termino inclinándose por el oficio que aprendió de su madre."
      },
      {
        "t": "p",
        "text": "Ambos niños cursaron sus primeros años de educación a unas cuantas cuadras de la casa de la hermana de su abuela, donde la familia se había instalado al llegar a la ciudad. Fue allí donde comenzaron a acostumbrarse a una vida exigente."
      },
      {
        "t": "p",
        "text": "María era lo que muchos habrían llamado una niña pródiga. Sacaba buenas calificaciones, rara vez se metía en problemas y llevaba el uniforme tan pulcro como se lo permitían las circunstancias. Siempre estaba pendiente de su abuela y de su tía abuela. A su alrededor persistía un olor a medicamentos, ungüentos y ropa guardada que, con los años, terminaría asociando con aquella etapa de su vida."
      },
      {
        "t": "p",
        "text": "Estudiaba por las mañanas y, a los catorce años, comenzó a trabajar en un hotel del centro. Lavaba sábanas, limpiaba habitaciones y aprendía a reconocer patrones."
      },
      {
        "t": "p",
        "text": "María no estaba dispuesta a que aquel trabajo fuera todo lo que pudiera alcanzar. Fue la primera de su familia en entrar a la preparatoria y, más adelante, consiguió que la aceptaran en la facultad de Ingeniería. Llegaba al hotel con dos libros de quinientas páginas y una bolsa de ropa sucia de su familia. Aprovechaba los ratos libres para estudiar y, cuando podía, lavaba allí las prendas que había llevado desde casa. Era una forma de ahorrar agua y jabón, pero también de sacarle provecho a cada minuto que pasaba lejos de los suyos."
      },
      {
        "t": "p",
        "text": "Fue en aquel hotel donde conoció a un gerente bastante mayor que ella. Tenía una familia acomodada y la costumbre de comportarse como un puberto incapaz de distinguir entre el interés, el derecho y la insistencia. Se acercaba a las trabajadoras con una confianza que nadie le había concedido, convencido de que bastaba con importunar para que alguna terminara cediendo a sus pequeñeces."
      },
      {
        "t": "p",
        "text": "María no era ingenua ni estaba dispuesta a dejarse menospreciar. Sabía reconocer las intenciones de aquel hombre y no necesitaba que nadie se las explicara. Sin embargo, también había algo en la atención que él le prestaba que le resultaba cariñosa. En medio de jornadas agotadoras, estudios y responsabilidades familiares, sentirse buscada tenía un atractivo propio. Quizá al principio fue curiosidad, quizá una forma de escapar por un momento de la vida que llevaba. Surgió algo que se parecía al amor, aunque nunca consiguiera desprenderse del todo de las circunstancias en que había nacido. Un amor frio, exasperante y repetitivo."
      },
      {
        "t": "p",
        "text": "No era una relación que viviera con libertad. Él regresaba a su familia y a las comodidades de su hogar; ella volvía al trabajo, a sus libros y a la vida que intentaba construir. Lo que compartían parecía pertenecer exclusivamente a aquellas horas en que coincidían en el hotel. Fuera de eso, no eran ni siquiera conocidos."
      },
      {
        "t": "p",
        "text": "La relación terminó cuando María dio a luz a Mariano."
      },
      {
        "t": "p",
        "text": "Le pidió al hombre que se fuera con ella a Estados Unidos, que abandonara a su esposa, de quien tantas veces había hablado pestes, y comenzara una vida con ella y con el hijo que acababa de nacer. Llegó a implorárselo de rodillas. Para entonces, María ya no estaba pidiendo únicamente que la eligiera a ella; estaba pidiendo que reconociera a su hijo y que asumiera una responsabilidad que hasta ese momento había podido mantener al margen de su vida. Él nunca dio la cara."
      },
      {
        "t": "p",
        "text": "María tuvo que continuar sin él, apoyándose en su familia y en todo lo que había conseguido construir hasta entonces. Con el tiempo terminaría su carrera y formaría otra familia, pero aquella ausencia nunca podría resolverse del todo. Mariano crecería sin conocer a su padre biológico. Hasta el día de hoy, el nombre de aquel hombre seguía perteneciendo a una historia que otros podían contarle, pero que él nunca había podido vivir por sí mismo. Nunca lo buscó y ni siquiera piensa que algún día lo buscara."
      },
      {
        "t": "p",
        "text": "Consiguió trabajo en la empresa que fabricaba troqueladoras, precisamente aquellas máquinas que habían lastimado a su padre. Sin embargo, ni siquiera haber llegado hasta allí le garantizó el reconocimiento que merecía. A lo largo de su carrera tuvo que enfrentarse al menosprecio por ser mujer y por sus orígenes, obstáculos que limitaron sus oportunidades y frenaron parte de su desarrollo profesional. Pero consiguió cambios importantes dentro de esa empresa para sus compañeras."
      },
      {
        "t": "p",
        "text": "Terminó casándose con un compañero de la secundaria que había ayudado al abuelo en su negocio de sastrería. Juntos formaron una nueva familia Palomar. María, madre de Mariano y Beatriz; una mujer trabajadora, con un talento natural para las ventas y unos ojos claros en los que, pese a las dificultades, siempre parecía mantenerse viva la esperanza."
      },
      {
        "t": "p",
        "text": "Gregorio, por su parte, nunca destacó tanto en los estudios ni tuvo la habilidad de su padre para la sastrería. Aun así, logró terminar la preparatoria y pasó varios años trabajando en empleos informales, hasta que decidió dar el salto hacia Estados Unidos."
      },
      {
        "t": "p",
        "text": "Treinta días de viaje, dos en la bestia, veinte días en el desierto y diez más escondido. Ese fue el precio inicial de su apuesta por el sueño americano."
      },
      {
        "t": "p",
        "text": "Al otro lado de la frontera consiguió abrirse camino. Al igual que Mariano, trabajó en una empresa de radio y televisión, donde aprendió sobre aquel mundo y tuvo la oportunidad de conocer a importantes artistas norteamericanos. Sin la posibilidad legal de regresar a México, pasó décadas lejos de su familia. Procuraba buscarlos cada Navidad y, aunque la ayuda económica que podía enviar era poca, se mantenía presente a su manera."
      },
      {
        "t": "p",
        "text": "Allá conoció al amor de su vida y tuvo tres hijos. Construyó una familia y seguía existiendo para la del otro lado de la frontera, sostenida por llamadas."
      },
      {
        "t": "p",
        "text": "Hasta que, un verano de los dos mil, fue deportado."
      },
      {
        "t": "break"
      },
      {
        "t": "capsule",
        "text": "[CÁPSULA DE AUDIO 21/11 — 19:22 h]"
      },
      {
        "t": "break"
      },
      {
        "t": "p",
        "text": "«Díganme ustedes… ¿en qué rincón de México no ha resonado la voz de Juan Gabriel? El Divo de Juárez vive en nuestras fiestas, en nuestras penas y en el sentimental de este país."
      },
      {
        "t": "p",
        "text": "Sin embargo, detrás del brillo, las lentejuelas y la sonrisa perpetua, la vida de Juanga siempre fue blanqueada. No tuvo una infancia fácil, ni conoció una felicidad plena en sus primeros años."
      },
      {
        "t": "p",
        "text": "A simple vista, «Hasta que te conocí» suena como la típica queja de despecho hacia un amor de pareja que nos partió el corazón. Pero la verdadera raíz de esta obra es mucho más desgarradora. Es el momento exacto en que un hijo deja de idealizar a su propia madre y la mira de frente, descubriendo a una mujer fría y de quien posiblemente nunca se podría conseguir una muestra de afecto."
      },
      {
        "t": "p",
        "text": "Pongan atención a cada verso. Los dejo con una verdadera joya de nuestra cultura.»"
      }
    ] },
    { number: 4, title: "Silvar Melodias", blocks: [
      {
        "t": "p",
        "text": "He gastado tantas plumas fingiendo que sé lo que quiero. He fingido tanto con tal de salir de este lugar. He gastado tanto que ya no estoy seguro de si vas a regresar."
      },
      {
        "t": "p",
        "text": "No existe una forma normal de saber quién está más cerca de tener éxito o de terminar perdiéndolo todo. No hay una manera humana de predecir si algún día será suficiente. Todo parece depender de qué tan fuerte puedes golpear la mesa cuando estás en desacuerdo o de qué tan rápido puedes correr detrás de quien te está negando una salida."
      },
      {
        "t": "p",
        "text": "Si miramos la historia de los Palomar desde un lugar neutral, si juzgamos sus acciones sin haber estado en sus zapatos, sería fácil decir que cometieron errores, que no eligieron lo mejor para ellos y que, por lo tanto, no merecen las cosas buenas que les han ocurrido."
      },
      {
        "t": "p",
        "text": "Mariano fue una decisión. Su hermana también. El regreso de Gregorio fue necesario. La muerte de la abuela, la madre de Rafael, también. Que María fuera engañada y abandonada, también."
      },
      {
        "t": "p",
        "text": "Todo fue necesario para que esta familia llegara hasta aquí. Para que cada uno tome sus propias decisiones, buenas o malas; para que las vidas de unos se crucen con las de otros y acaben convirtiéndose en algo que ninguno habría podido anticipar. Pero ¿quién puede decir que algo fue bueno o malo sin conocer todo lo que vino después? ¿Quién puede separar lo que una persona perdió de aquello que, gracias a ello o independientemente de ello, aprendió?"
      },
      {
        "t": "p",
        "text": "Rómpeme la nariz si eso te hace sentir mejor. Si tú no buscas ser más y yo quiero tenerlo todo, la cadena no tiene hileras."
      },
      {
        "t": "p",
        "text": "Mariano busca a diario una tienda de artesanías que está a tres calles de la puerta principal de la estación. Al entrar a su descanso, primero pasa a saludar al zapatero que se encuentra al otro lado de la calle. Le compra un cigarro y una caja de chicles. Después camina dos calles y se detiene a saludar a los amigos de su padre, que siempre están en la misma esquina, repartiendo folletos de una iglesia protestante que le da una vuelta un tanto cruel a la historia cristiana."
      },
      {
        "t": "p",
        "text": "Tienda de Artesanías y Recuerdos Cristianos — Mariam"
      },
      {
        "t": "p",
        "text": "La tienda está atendida por una de sus amigas, Mariam Cornejo, quien le ayudó a encontrar al dueño original del edificio y estuvo con él durante las primeras semanas, limpiando y pintando las salas y la recepción."
      },
      {
        "t": "p",
        "text": "Mariam había sido amable con un hombre al que apenas conocía cuando este entró corriendo para resguardarse de la lluvia una tarde de noviembre. Mariano había pasado todo el día buscando a algún vecino que pudiera darle una pista sobre quién era aquel señor. Los habitantes del edificio decían que no tenían información. La mayoría había llegado a la ciudad más tarde y solo alcanzó a conocerla cuando las empresas ya estaban en pleno apogeo y su eventual fracaso comenzaba a perfilarse."
      },
      {
        "t": "p",
        "text": "Mariam le vendió una artesanía tabasqueña a cambio de que terminara contándole que aquel viejo era su padrastro. Risueña, decía conocer cada pueblo remoto del sur del país. Había nacido en los alrededores de la ciudad de Puebla y había migrado a la capital cuando su madre se casó con su padrastro. Tenían eso en común: ambos habían crecido sin un padre y habían encontrado esa figura en alguien extraño."
      },
      {
        "t": "p",
        "text": "En esta ocasión, al entrar no encontró a nadie. Por fin podía recorrer el local y tocar lo que quisiera sin las miradas vigilantes de su amiga."
      },
      {
        "t": "p",
        "text": "Pasillos y pasillos. Estanterías repletas de piezas, grabados y telas que podrían costar una casa entera. Sin embargo, por alguna razón, Mariam casi regalaba algunas de ellas cuando la persona que entraba le parecía interesada en escucharla o, en su defecto, respetuosa."
      },
      {
        "t": "p",
        "text": "Al mirar los estantes, Mariano notaba un patrón claro entre las piezas que sabía que a ella le gustaban y aquellas que tenía a la venta por compromiso o por alguna consideración práctica. Algunas contenían grabados que, a simple vista, parecían rasguños. Sin Mariam en la tienda, nunca habría entendido qué representaban."
      },
      {
        "t": "p",
        "text": "Tenía libertad para tocar lo que le placiera, incluso para robar si fuera esa clase de persona. Podía llevarse cualquier cosa sin sentir remordimiento. Pero quienes eran capaces de hacerlo ni siquiera tenían idea de cuánto podía venderse un guardapelo hecho con huesos de venado y con cuarzo rosa incrustado."
      },
      {
        "t": "p",
        "text": "La pieza era fea, pero su precio bastaría para pagar el sueldo de un mes de sus becarios."
      },
      {
        "t": "p",
        "text": "—¡El letrero dice NO TOCAR!"
      },
      {
        "t": "p",
        "text": "Un grito desde la trastienda estuvo a punto de hacerle caer la pieza."
      },
      {
        "t": "p",
        "text": "—¿Quién te dio permiso de tocar mis cosas, Palomar? Te aprovechas de que me di un coyotito."
      },
      {
        "t": "p",
        "text": "—¿Tienes una cámara o qué? Si ni siquiera te veo."
      },
      {
        "t": "p",
        "text": "—Te estoy vigilando todo el tiempo, Palomar. Tienes las manos muy metiches y eres de mantequilla."
      },
      {
        "t": "p",
        "text": "—Ay, por favor, mujer. ¿Cuándo en la vida te he roto algo… que sea caro?"
      },
      {
        "t": "p",
        "text": "—Y mejor ni te atrevas. Con esa estación sucia que tienes, nunca podrías pagármelo."
      },
      {
        "t": "p",
        "text": "Mariam soltó una risa burlona y socarrona a la vez. Se limpió los ojos y salió de su escondite."
      },
      {
        "t": "p",
        "text": "—Tampoco es necesario que busques hacerme daño con tus comentarios. Pero, en serio, ¿cómo te enteraste de que estaba aquí? Si no hice ruido."
      },
      {
        "t": "p",
        "text": "—¿Ruido? Haces un escándalo con ese silbato tuyo. En serio, necesitas dejar de silbar a cada rato."
      },
      {
        "t": "p",
        "text": "—No es cierto. No me la paso silbando. Solo de vez en cuando."
      },
      {
        "t": "p",
        "text": "—Siempre que piensas que estás solo, empiezas a tararear o a silbar alguna canción. Y no sería ninguna molestia si lo hicieras bien."
      },
      {
        "t": "p",
        "text": "—¿Estás insinuando que tarareo mal o qué?"
      },
      {
        "t": "p",
        "text": "—Súper desafinado, diría yo."
      },
      {
        "t": "p",
        "text": "—Entonces no sé por qué te quejas. Si tan mal lo hago, deberías agradecer que no me escuches cantar."
      },
      {
        "t": "p",
        "text": "—¿Y quién te dijo que no te escucho cantar?"
      },
      {
        "t": "p",
        "text": "Mariano jugueteo con el guardapelo en sus manos."
      },
      {
        "t": "p",
        "text": "—No me digas que también me escuchas cuando estoy en la estación."
      },
      {
        "t": "p",
        "text": "—Palomar, te escucharía, aunque estuvieras al otro lado de la ciudad. Tienes esa molesta costumbre de hacer ruido cuando estás pensando."
      },
      {
        "t": "p",
        "text": "—No hago ruido."
      },
      {
        "t": "p",
        "text": "—Claro que no. Y yo no vendo artesanías."
      },
      {
        "t": "p",
        "text": "Mariano soltó una risa y volvió a mirar los estantes. Había cosas que Mariam podía decirle sin que le molestaran. Otras, en cambio, le daban ganas de marcharse antes de que encontrara la manera de hacer la siguiente pregunta."
      },
      {
        "t": "p",
        "text": "—¿Y qué se supone que estoy pensando cuando silbo?"
      },
      {
        "t": "p",
        "text": "Mariam se encogió de hombros."
      },
      {
        "t": "p",
        "text": "—Eso tendrías que decírmelo tú."
      },
      {
        "t": "p",
        "text": "Por un momento, Mariano no encontró nada que responder."
      },
      {
        "t": "p",
        "text": "La puerta se abrió y una corriente de viento cortó el silencio."
      },
      {
        "t": "p",
        "text": "—Buenas tardes. Venimos de parte del canal y queremos hacerle una entrevista al dueño. ¿Nos permitiría unos minutos, señor?"
      },
      {
        "t": "p",
        "text": "—Disculpe, yo solo vengo a comprar. La buscan a ella."
      },
      {
        "t": "p",
        "text": "El entrevistador se dirigió a Mariam y comenzó a inundarla con explicaciones y condiciones. Mientras tanto, Mariano volvió a husmear entre los objetos. Miraba de reojo lo que hacían y luego se distraía con las rarezas que encontraba. Volvió a silbar, esta vez más bajito, para no interrumpir."
      },
      {
        "t": "p",
        "text": "—Bueno, entonces dígame, señora Conejo, ¿cuánto tiempo lleva abierta su tienda? Podemos ver muchísimas cosas aquí. ¿Qué nos puede decir sobre ellas? ¿De dónde son estos pequeños muñecos? ¿Cuánto valen?"
      },
      {
        "t": "p",
        "text": "—Señora Cornejo, como las cornejas, las aves. ¿Las conoce? Son un tipo de cuervo, bastante común, y su característica principal es su plumaje completamente negro."
      },
      {
        "t": "p",
        "text": "—Muy interesante. ¿Tiene alguna artesanía de aves? Nos gustaría tomarle algunas fotografías."
      },
      {
        "t": "p",
        "text": "Mariano escuchaba y se aguantaba la risa mientras revisaba unos libros de una imprenta extinta."
      },
      {
        "t": "p",
        "text": "—Así es. Sígame, de este lado tenemos esta figura oaxaqueña que representa un alebrije inspirado en las aves. Tiene ciertos rasgos parecidos a los de un quetzal, cuenta con plumaje real y detalles en los ojos tallados en jade. Como puede observar…"
      },
      {
        "t": "p",
        "text": "—¡Muy hermosa! ¿De qué localidad la compró? ¿Qué precio tendría en una galería? ¿Estaría interesada en llevar algunas de sus piezas a una exposición?"
      },
      {
        "t": "p",
        "text": "Mariam no respondió de inmediato. Se quedó mirando la figura, como si acabara de verla con otros ojos."
      },
      {
        "t": "p",
        "text": "—¿A una exposición? —repitió—. Antes tendría que saber qué tipo de exposición es. No todas las piezas están hechas para ponerse detrás de un vidrio y pegarles una etiqueta con su precio."
      },
      {
        "t": "p",
        "text": "El entrevistador sonrió, quizá pensando que aquello era una manera de negociar."
      },
      {
        "t": "p",
        "text": "—Por supuesto. Podríamos hablar de las condiciones más adelante. Lo importante es que tiene piezas muy interesantes."
      },
      {
        "t": "p",
        "text": "—No son interesantes solo porque sean bonitas —dijo Mariam, sin perder la amabilidad—. Cada una tiene su historia. Algunas llegaron aquí porque alguien necesitaba venderlas; otras fueron recuerdos de algunos viajes. Y hay algunas que todavía no me decido a vender."
      },
      {
        "t": "p",
        "text": "Mariano levantó la mirada del libro. Nunca se había detenido a pensar cuánto sabía de ellas ni cuánto significaban para ella."
      },
      {
        "t": "p",
        "text": "—Entonces, ¿podría decirnos cuáles son las más valiosas? —preguntó el entrevistador."
      },
      {
        "t": "p",
        "text": "Mariam en mueco la cara."
      },
      {
        "t": "p",
        "text": "—Depende de quién pregunte y de lo que entienda por valioso."
      },
      {
        "t": "p",
        "text": "Mariano volvió a bajar la vista, ocultando una sonrisa. Sin darse cuenta, comenzó a silbar otra vez."
      },
      {
        "t": "break"
      },
      {
        "t": "capsule",
        "text": "[CÁPSULA DE AUDIO 19/07 — 20:14 h]"
      },
      {
        "t": "break"
      },
      {
        "t": "p",
        "text": "«¡Esta canción la está rompiendo y es bastante reciente! ¿Quién no ha sentido que, para esa persona de la que anda enamorado, ni siquiera existe? Todos queremos que nos miren con ojos de amor, de la misma manera en que nosotros miramos a quien nos gusta."
      },
      {
        "t": "p",
        "text": "En esta pieza, Iván Cornejo expresa la esencia de su tercer álbum de estudio, «Mirada», un proyecto de este artista mexicano-estadounidense que mezcla sus influencias y su sensibilidad musical."
      },
      {
        "t": "p",
        "text": "Además, compartió en sus plataformas un pequeño video ilustrativo inspirado en el juego de la lotería. Un artista joven que logra combinar elementos de sus dos culturas de una manera muy interesante."
      },
      {
        "t": "p",
        "text": "¡Los dejo con esta gran canción! Y todos después de mí:"
      },
      {
        "t": "p",
        "text": "«Quiero tu atención y no tu espalda»."
      },
      {
        "t": "p",
        "text": "»"
      }
    ] },
  ] satisfies SuperlibroChapter[],
};
