import { useEffect, useRef, useState } from 'react';
import LetterFire from './LetterFire.jsx';
import Mailbox3D from './Mailbox3D.jsx';
import StylistCameo from '../Cosecha/StylistCameo.jsx';
import MovieTickets from '../Cosecha/MovieTickets.jsx';

function CloseButton({ onClick }) {
  return <button type="button" className="letter-paper__close" onClick={onClick} aria-label="Cerrar carta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg></button>;
}

function LetterDialog({ dialogRef, titleId, date, title, fire = false, onClose, children }) {
  return (
    <dialog className="letter-dialog" ref={dialogRef} onClose={onClose} onClick={(event) => { if (event.target === dialogRef.current) dialogRef.current.close(); }} aria-labelledby={titleId}>
      <div className={`letter-paper${fire ? ' letter-paper--fire' : ''}`}>
        <CloseButton onClick={() => dialogRef.current?.close()} />
        <span className="letter-paper__flower" aria-hidden="true">♡</span>
        <p className="letter-paper__date">{date}</p>
        <h3 id={titleId}>{title}</h3>
        {children}
        <p className="letter-paper__signature">Con muchísimo amor, <strong>FA ❤️</strong></p>
        {fire && <LetterFire />}
      </div>
    </dialog>
  );
}

// Sobres por repisa: tres en pantallas anchas y dos en el celular, para que nunca se corten.
function useLettersPerShelf() {
  const query = '(min-width: 760px)';
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setWide(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return wide ? 3 : 2;
}

export default function LetterPreview({ movie = false, christmas = false }) {
  const thirtyOneRef = useRef(null);
  const fiveMonthsRef = useRef(null);
  const archiveRef = useRef(null);
  const perShelf = useLettersPerShelf();

  // Cartas del estante, de la más reciente a la más antigua.
  // Cuando haya una carta nueva, va en el buzón: quita `empty` de <Mailbox3D> y conecta `onOpen`.
  const savedLetters = [
    { key: 'thirty-one-months', ref: thirtyOneRef, date: '28 · 11', title: '31 meses', label: 'Abrir carta de los treinta y un meses' },
    { key: 'five-months', ref: fiveMonthsRef, date: '28 · 09', title: '29 meses', label: 'Abrir carta de los veintinueve meses' },
    { key: 'love-day', ref: archiveRef, date: '21 · 09', title: 'Día del Amor', label: 'Abrir carta del 21 de septiembre' },
  ];

  const mailboxParts = (
    <>
      <span className="love-mailbox__box" aria-hidden="true"><span className="love-mailbox__door"><b>F &amp; G</b><i>♡</i></span></span>
      <span className="love-mailbox__flag" aria-hidden="true"><i /><b>♡</b></span>
      <span className="love-mailbox__post" aria-hidden="true" />
      <span className="love-mailbox__ground" aria-hidden="true" />
    </>
  );

  // Los días de la película el buzón guarda las dos entradas del cine; al tocarlo se abren en grande.
  const flatMailbox = (
    <div className="love-mailbox love-mailbox--empty" role="img" aria-label="El buzón está vacío por ahora">
      {mailboxParts}
      <span className="love-mailbox__hint">El buzón está vacío por ahora</span>
    </div>
  );
  const shelves = Array.from({ length: Math.ceil(savedLetters.length / perShelf) }, (_, index) => savedLetters.slice(index * perShelf, (index + 1) * perShelf));

  const mailbox = movie ? (
    <div className="mailbox-scene">
      <span className="mailbox-scene__spark mailbox-scene__spark--one" aria-hidden="true">✦</span>
      <span className="mailbox-scene__spark mailbox-scene__spark--two" aria-hidden="true">♡</span>
      <MovieTickets mailboxParts={mailboxParts} />
    </div>
  ) : (
    <div className="mailbox-scene mailbox-scene--3d">
      <Mailbox3D empty christmas={christmas} fallback={flatMailbox} />
    </div>
  );

  return (
    <>
      {movie ? <div className="mailbox-stage"><StylistCameo />{mailbox}</div> : mailbox}

      <div className="letter-archive">
        <div className="letter-archive__heading"><span>CARTAS QUE GUARDAMOS</span><small>{String(savedLetters.length).padStart(2, '0')} cartas</small></div>
        {shelves.map((shelf, shelfIndex) => (
          <div className="letter-shelf" key={shelf[0].key}>
            <div className="letter-shelf__row">
              {shelf.map((letter, index) => (
                <button className="letter-envelope" type="button" key={letter.key} style={{ '--tilt': `${(shelfIndex + index) % 2 ? 2.2 : -2.2}deg` }} onClick={() => letter.ref.current?.showModal()} aria-label={letter.label}>
                  <span className="letter-envelope__back" aria-hidden="true" />
                  <span className="letter-envelope__paper" aria-hidden="true">♡</span>
                  <span className="letter-envelope__pocket" aria-hidden="true" />
                  <span className="letter-envelope__flap" aria-hidden="true" />
                  <span className="letter-envelope__seal" aria-hidden="true">F&amp;G</span>
                  <span className="letter-envelope__label"><small>{letter.date}</small><strong>{letter.title}</strong></span>
                </button>
              ))}
            </div>
            <span className="letter-shelf__plank" aria-hidden="true" />
          </div>
        ))}
      </div>

      <LetterDialog dialogRef={thirtyOneRef} titleId="thirty-one-letter-title" date="DOS AÑOS Y SIETE MESES" title="Bueno mi amor:" fire>
        <p>Quería decirte que feliz 31 meses a tu ladooo. Te amo demasiado, mi amor, eres el amor de mi vida. Amo pasar cada momento contigo.</p>
        <p>Te amo demasiado, mi amor. Sé que muchas veces no soy el mejor demostrando todo, pero quiero que sepas que pienso en ti cada momento de mi vida, que lo único que quiero es verte feliz y que estés bien.</p>
        <p>Gracias por todo, por cada detalle, por estar conmigo siempre, por elegirme. Gracias, te amo, y sé que serán muchísimos meses más.</p>
        <p className="letter-paper__ember-line">Te amo como el fuego a las brasas.</p>
      </LetterDialog>

      <LetterDialog dialogRef={fiveMonthsRef} titleId="five-months-letter-title" date="DOS AÑOS Y CINCO MESES" title="Mi amor:">
        <p>Mi amorcito, felices 2 años y 5 meses. Te amo demasiado, mi amor de mi vida. Gracias por todo, por cada detalle, por siempre estar conmigo y por amarme cada día más.</p>
        <p>Sé que no fue un mes fácil para nosotros, que pasamos por muchas cosas y que estos últimos días fueron especialmente difíciles por todo lo que está pasando con tu familia. Pero quiero que sepas que pase lo que pase y al final de cada día, siempre estaré contigo y para ti, mi amor. Quiero decirte que te elijo cada día y que quiero seguir construyendo muchas cosas bonitas a tu lado.</p>
        <p>Quiero ser siempre ese hombro en el que puedas apoyarte y desahogarte, ese abrazo que te abrigue, calme y te haga sentir segura, y ese beso en la frente acompañado de un “te amo” que te recuerde lo especial, amada y maravillosa que eres. Quiero que sepas que conmigo siempre puedes ser tú, que no tienes que guardarte nada y que tanto en los días bonitos como en los más difíciles, voy a querer acompañarte y estar a tu lado.</p>
        <p>Te amo muchísimo, mi amor. Gracias por estos 2 años y 5 meses tan bonitos, por cada momento que hemos compartido, por todo lo que hemos aprendido juntos y por permitirme seguir formando parte de tu vida. Me siento muy afortunado de tenerte a mi lado y espero que nos queden muchísimos meses y años más para seguir amándonos, creciendo juntos y creando recuerdos que sean solo nuestros.</p>
        <p>Te amo demasiado, Grace. Feliz 2 años y 5 meses, mi niña bonita.</p>
      </LetterDialog>

      <LetterDialog dialogRef={archiveRef} titleId="archived-letter-title" date="21 DE SEPTIEMBRE DE 2026" title="Bueno mi amorcito:">
        <p>Quería desearte un muy feliz Día del Amor. Te amo muchísimo mi vida, y de verdad no sabes cuánto amo poder compartir este día a tu lado y tener la oportunidad de hacerte sentir lo más especial posible, así como tú lo haces conmigo.</p>
        <p>Hoy quiero recordarte todo el amor que te tengo, todo el cariño que siento por ti y todo el esfuerzo que pongo día tras día para seguir conquistando tu corazón, para seguir haciendo que me elijas cada día y, sobre todo, para que puedas seguir enamorándote de mí tanto como yo lo hago de ti.</p>
        <p>Es difícil expresar con palabras todo lo que pienso y siento por ti, Grace. A veces siento que cualquier palabra se queda corta. Pero todas terminan llevándome a la misma conclusión: quiero seguir eligiéndote cada día y seguir amándote cada vez más.</p>
        <p>Gracias por enseñarme tanto, por ayudarme a crecer y por cada momento, cada sonrisa, cada abrazo y cada recuerdo que hemos construido juntos.</p>
        <p>Eres uno de los regalos más bonitos que me ha dado la vida. Te amo con toda mi alma, con todo mi corazón y con todo lo que soy.</p>
        <p>Feliz Día del Amor, mi vida.<br />Hoy, mañana y todos los días que me queden, quiero seguir eligiéndote.</p>
      </LetterDialog>
    </>
  );
}
