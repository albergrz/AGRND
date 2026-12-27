/** Todo lo que identifica a la marca. Cambiar el nombre aquí lo cambia en toda la web, también en el logotipo. */
export const marca = {
  nombre: 'AGRND',
  /** El titular de la portada. La última línea es la que crece al abrir la página. */
  titular: ['Tu idea,', 'pero en', 'grande.'],
  oficio: 'Desarrollo web, software e IA',
  entrada: 'Cuéntamela con una frase o con un dibujo en una servilleta, y te la devuelvo funcionando.',
  /** Se va rellenando al bajar. Cada [web] y cada [programa] es un hueco donde aparece una imagen de lo que has hecho. */
  presentacion: `Soy AGRND. Hago webs [web], programas para negocios [programa] y bots a medida. Lo diseño y lo programo yo, así que lo que ves en el dibujo es lo que acaba en la pantalla. [web] Todo sale de una sola idea, y lo demás crece a partir de ella.`,
  descripcion: 'Desarrollo web, software a medida e IA para empresas. Tú traes la idea y yo la hago crecer. Mira lo que he hecho.',
};

/** Lo primero que se ve al entrar: qué haces por quien entra, de un vistazo. */
export const inicio = {
  /** «Webs, software e IA para tu negocio.» Cada palabra se subraya a la vez que su tarjeta. */
  despues: 'para tu negocio.',
  /** Lo que leen Google y los lectores de pantalla. */
  leido: 'Webs, software e IA para tu negocio.',
  lema: 'Tu idea, pero en grande.',
  entrada: 'Diseño y desarrollo a medida, con el precio cerrado antes de empezar.',
  ofrezco: [
    { id: 'web', antes: '', que: 'Webs', nombre: 'Desarrollo web', frase: 'Para que te entiendan y te escriban.' },
    { id: 'software', antes: ', ', que: 'software', nombre: 'Software a medida', frase: 'Para llevar las cuentas sin libreta.' },
    { id: 'ia', antes: ' e ', que: 'IA', nombre: 'IA para empresas', frase: 'Para contestar aunque estés cerrado.' },
  ],
  /** La demostración de la tarjeta de IA. Las respuestas están escritas aquí: no llama a ninguna IA ni cuesta nada.
      Cada pregunta da cuatro pasos, dos antes de contestar y dos al elegir una opción. Donde pone {} sale lo elegido (en los pasos, solo lo que va antes de la coma). */
  demo: {
    escena: 'Son las 23:47 y la peluquería está cerrada. Pregúntale algo:',
    preguntas: [
      {
        pregunta: '¿Hay hueco el sábado?',
        pasos: [['Lee el mensaje', '23:47'], ['Mira la agenda', 'sábado'], ['Apunta la cita', '{}'], ['Manda el aviso', 'viernes']],
        respuesta: 'Sí, a las 10:30 y a las 12:00. ¿Cuál prefieres?',
        opciones: ['10:30', '12:00'],
        cierre: 'Hecho: sábado a las {}. El viernes te lo recuerdo.',
      },
      {
        pregunta: '¿Cuánto cuesta un corte?',
        pasos: [['Lee el mensaje', '23:47'], ['Mira las tarifas', 'cortes'], ['Apunta la cita', '{}'], ['Manda el aviso', 'viernes']],
        respuesta: 'De mujer, 22 €. De hombre, 14 €. ¿Te apunto el sábado?',
        opciones: ['10:30', '12:00'],
        cierre: 'Hecho: sábado a las {}. El viernes te lo recuerdo.',
      },
      {
        pregunta: 'Necesito cambiar mi cita',
        pasos: [['Lee el mensaje', '23:47'], ['Encuentra la cita', 'jueves'], ['Cambia el día', '{}'], ['Libera el hueco', 'jueves']],
        respuesta: 'La tienes el jueves a las 17:00. ¿A cuándo la paso?',
        opciones: ['Viernes, 11:00', 'Sábado, 12:00'],
        cierre: 'Cambiada al {}. La del jueves queda anulada.',
      },
    ],
  },
};

export interface Lanzamiento {
  /** Nombre corto: con él se encuentran su teaser y su portada. */
  id: string;
  nombre: string;
  frase: string;
  /** Su página, si la tiene y está a la vista: por ejemplo '/programas/apartado'. */
  ficha?: string;
  /** Cuando ya se pueda instalar o comprar, pon aquí la dirección: el hueco del correo se cambia por un botón. */
  enlace?: string;
  boton?: string;
}
/** Todo lo que se puede pedir, escrito, justo debajo del principio. `opcion` es lo que queda marcado en el formulario. */
export const servicios = {
  titular: 'Servicios',
  entrada: 'Diseño, desarrollo y automatización. Cada proyecto se hace a medida.',
  lista: [
    { id: 'web', nombre: 'Desarrollo web', opcion: 'Quiero una web', frase: 'Diseño UI/UX y programación, sin plantillas', cosas: ['Webs corporativas', 'Landing pages', 'E-commerce', 'Diseño UI/UX', 'Webs 3D interactivas', 'WordPress a medida', 'Rediseño web'] },
    { id: 'software', nombre: 'Software a medida', opcion: 'Quiero software a medida', frase: 'Aplicaciones para gestionar tu negocio', cosas: ['Aplicaciones web', 'Apps móviles (PWA)', 'Software de gestión', 'Dashboards', 'Reservas online', 'Control de caja', 'Extensiones de Chrome'] },
    { id: 'ia', nombre: 'IA para empresas', opcion: 'Quiero IA para mi empresa', frase: 'Agentes de IA y automatización de procesos', cosas: ['Agentes de IA', 'Chatbots', 'Automatización de procesos', 'Asistentes de voz', 'Email automatizado', 'Transcripción de audio'] },
    { id: 'video', nombre: 'Vídeo y 3D', opcion: 'Quiero un vídeo', frase: 'Contenido para anuncios y redes', cosas: ['Spots publicitarios', 'Motion graphics', 'Vídeo para redes', 'Render 3D de producto', 'Locución'] },
  ],
};

/** Tiene su página, /lanzamiento, y un aviso arriba del todo de la portada. El vídeo se prepara con `npm run lanzamiento`. Con null, no salen. */
export const lanzamiento: Lanzamiento | null = {
  id: 'apartado',
  nombre: 'Apartado',
  frase: 'Tu Gmail, ordenado solo. Enciendes lo que quieras y cada correo se va a su sitio.',
};

/** Los trabajos destacados de la portada, en este orden. Todos están en /trabajos. */
export const enPortada = ['remolino', '911', 'deriva', 'hilafino'];

/** Lo que se pregunta cualquiera antes de escribir. */
export const precio = {
  /** La segunda palabra se cierra al llegar. */
  titular: ['Precio', 'cerrado', 'antes de empezar.'],
  entrada: 'Me cuentas lo que necesitas y te digo cuánto cuesta. No empiezo hasta que me digas que sí.',
  incluye: [
    'Hecho desde cero para ti, sin plantillas',
    'Primero el dibujo, para cambiar lo que haga falta antes de programarlo',
    'Funcionando en el móvil y en el ordenador',
    'Hablas siempre conmigo, que soy quien lo hace',
  ],
  dudas: [
    { p: '¿Por qué no hay una lista de precios?', r: 'Porque todo es a medida: no cuesta lo mismo una web de una página que un programa para llevar las cuentas. Cuéntame lo tuyo y te digo tu precio.' },
    { p: '¿Cuánto tardas?', r: 'Depende de lo que pidas. Te digo la fecha a la vez que el precio, antes de empezar.' },
    { p: '¿Qué tengo que darte?', r: 'Para empezar, una frase. Después, lo que ya tengas: fotos, textos, el logotipo. Si te falta algo, lo vemos.' },
    { p: '¿Y si no me gusta?', r: 'Para eso está el dibujo. Lo ves antes de que exista y cambiamos lo que haga falta. No lo programo hasta que lo veas claro.' },
    { p: 'Ya tengo web. ¿La puedes arreglar?', r: 'Enséñamela y te digo si compensa arreglarla o hacer una nueva.' },
  ],
};

/** Rellena lo que quieras enseñar. Lo que quede vacío no aparece en la web publicada. */
export const contacto = {
  correo: 'info@agrndstudio.com',
  /** Lo que prometes junto al formulario. El correo que te llega te recuerda hasta cuándo tienes. */
  promesa: 'Respuesta en menos de 24 horas.',
  /** Sale abajo del todo, junto a la chincheta. */
  lugar: 'Madrid',
  x: 'agrndstudio', // solo el usuario, sin @
  instagram: 'agrndstudio', // solo el usuario, sin @
};
