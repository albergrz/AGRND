/** Todo lo que identifica a la marca. Cambiar el nombre aquí lo cambia en toda la web, también en el logotipo. */
export const marca = {
  nombre: 'AGRND',
  /** El titular de la portada. La última línea es la que crece al abrir la página. */
  titular: ['Tu idea,', 'pero en', 'grande.'],
  oficio: 'Webs, programas y bots',
  entrada: 'Cuéntamela con una frase o con un dibujo en una servilleta, y te la devuelvo funcionando.',
  /** Se va rellenando al bajar. Cada [web] y cada [programa] es un hueco donde aparece una imagen de lo que has hecho. */
  presentacion: `Soy AGRND. Hago webs [web], programas para negocios [programa] y bots a medida. Lo diseño y lo programo yo, así que lo que ves en el dibujo es lo que acaba en la pantalla. [web] Todo sale de una sola idea, y lo demás crece a partir de ella.`,
  descripcion: 'Webs, programas para negocios y bots a medida. Tú traes la idea y yo la hago crecer. Mira lo que he hecho.',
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
/** Lo primero que se ve al entrar. El vídeo se prepara con `npm run lanzamiento`. Con null, la web empieza por el titular. */
export const lanzamiento: Lanzamiento | null = {
  id: 'apartado',
  nombre: 'Apartado',
  frase: 'Tu Gmail, ordenado solo. Enciendes lo que quieras y cada correo se va a su sitio.',
};

/** Rellena lo que quieras enseñar. Lo que quede vacío no aparece en la web publicada. */
export const contacto = {
  correo: 'info@agrndstudio.com',
  /** Lo que prometes junto al formulario. El correo que te llega te recuerda hasta cuándo tienes. */
  promesa: 'Contesto en menos de un día.',
  /** Sale abajo del todo, junto a la chincheta. */
  lugar: 'Madrid',
  x: 'agrndstudio', // solo el usuario, sin @
  instagram: 'agrndstudio', // solo el usuario, sin @
};
