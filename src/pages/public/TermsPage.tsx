import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const SECTIONS_ES = [
  {
    title: '1. Definiciones',
    items: [
      'Plataforma: El sitio web y los servicios relacionados donde se publican y gestionan los torneos de Dtowin.',
      'Organizador: La persona o entidad responsable de crear y administrar un torneo en la plataforma.',
      'Participante: Usuario que se inscribe y/o compite en un torneo.',
      'Proveedor de identidad y datos: Servicios de autenticación y almacenamiento (Firebase / Google / Discord) usados por la Plataforma.',
    ],
  },
  {
    title: '2. Elegibilidad',
    items: [
      'Tener la edad mínima requerida especificada en cada torneo o contar con consentimiento de un tutor legal.',
      'Cumplir con las reglas específicas del torneo (formato, rank cap, requisitos técnicos y horarios).',
      'No estar sancionado ni suspendido de la plataforma por infracciones previas.',
    ],
  },
  {
    title: '3. Registro e identidad',
    body: 'El registro y la autenticación pueden realizarse mediante proveedores de terceros (como Google Sign-In a través de Firebase o vinculación de Discord OAuth). Al usar estos métodos autorizas a la Plataforma a acceder únicamente a la información mínima necesaria para operar torneos, leaderboards y perfiles.',
  },
  {
    title: '4. Inscripciones y Check-in',
    items: [
      'Los detalles de inscripción, fechas, rank caps y límites de plazas se muestran en la tarjeta de cada torneo.',
      'Las inscripciones no son transferibles salvo autorización expresa del Organizador.',
      'En los torneos con etapa de Check-in, es responsabilidad del jugador confirmar asistencia dentro del horario establecido.',
    ],
  },
  {
    title: '5. Reglas de competición y conducta',
    items: [
      'Actuar con deportividad y respeto hacia participantes, organizadores y staff.',
      'No utilizar trampas, software no autorizado, cuentas múltiples (smurfing) ni explotar errores del sistema.',
      'Aceptar las decisiones técnicas y disciplinarias de los organizadores o árbitros designados.',
    ],
  },
  {
    title: '6. Premios, puntos y badges',
    body: 'Los organizadores se reservan el derecho de verificar la identidad y elegibilidad de los ganadores antes de entregar premios, puntos o badges, así como retenerlos o anularlos en caso de fraude o incumplimiento de las normas.',
  },
  {
    title: '7. Tratamiento de datos y privacidad',
    body: 'La Plataforma recopila y procesa los datos necesarios para operar torneos (nombre, correo, cuentas de juego vinculadas, usuario de Discord y resultados), almacenados mediante servicios de Firebase/Google Cloud.',
  },
  {
    title: '8. Seguridad, disponibilidad y modificaciones',
    body: 'La Plataforma adopta medidas razonables de seguridad técnica y puede modificar estos Términos y Condiciones cuando sea necesario. El uso continuado del servicio implica la aceptación de las condiciones vigentes.',
  },
];

const SECTIONS_EN = [
  {
    title: '1. Definitions',
    items: [
      'Platform: The website and related services where Dtowin tournaments are published and managed.',
      'Organizer: The person or entity responsible for creating and running a tournament on the platform.',
      'Participant: Any user who registers and/or competes in a tournament.',
      'Identity & Data Providers: Third-party authentication and storage services (Firebase / Google / Discord) used by the Platform.',
    ],
  },
  {
    title: '2. Eligibility',
    items: [
      'Meet the minimum age required for each tournament or have legal guardian consent.',
      'Comply with tournament-specific rules (format, rank cap, technical requirements, and schedules).',
      'Not be banned or suspended from the platform due to previous rule violations.',
    ],
  },
  {
    title: '3. Registration & Identity',
    body: 'Account sign-up and login may use third-party providers (such as Google Sign-In via Firebase or Discord OAuth linking). By using these methods, you authorize the Platform to access only the minimal information needed to operate tournaments, leaderboards, and profiles.',
  },
  {
    title: '4. Registrations & Check-in',
    items: [
      'Registration details, dates, rank caps, and slot limits are shown on each tournament card.',
      'Registrations are non-transferable unless explicitly approved by the Organizer.',
      'For tournaments with a Check-in phase, players are responsible for confirming attendance within the scheduled window.',
    ],
  },
  {
    title: '5. Competition Rules & Conduct',
    items: [
      'Show good sportsmanship and respect toward participants, organizers, and staff.',
      'Do not cheat, use unauthorized software, smurf/multi-account, or exploit system bugs.',
      'Respect technical and disciplinary rulings made by organizers or designated referees.',
    ],
  },
  {
    title: '6. Prizes, Points & Badges',
    body: 'Organizers reserve the right to verify winner identity and eligibility before awarding prizes, points, or badges, and to withhold or revoke them in cases of fraud or rule violations.',
  },
  {
    title: '7. Data & Privacy',
    body: 'The Platform collects and processes data strictly required to operate tournaments (display name, email, linked game accounts, Discord username, and match results), stored using Firebase/Google Cloud services.',
  },
  {
    title: '8. Security, Availability & Updates',
    body: 'The Platform takes reasonable technical security measures and may update these Terms and Conditions when needed. Continued use of the service constitutes acceptance of the current terms.',
  },
];

export function TermsPage() {
  const { language, t } = useLanguage();
  const sections = language === 'en' ? SECTIONS_EN : SECTIONS_ES;

  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('terms.back')}
      </Link>

      <div className="glass-card rounded-3xl p-6 sm:p-10">
        <div className="mb-6 border-b border-white/10 pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
            <FileText className="h-3.5 w-3.5" />
            {t('terms.badge')}
          </span>
          <h1 className="mt-3 text-3xl font-black text-white">{t('terms.title')}</h1>
          <p className="mt-2 text-sm text-slate-400">{t('terms.intro')}</p>
        </div>

        <div className="space-y-6">
          {sections.map((section) => (
            <div key={section.title} className="space-y-2">
              <h2 className="text-lg font-bold text-white">{section.title}</h2>
              {section.body && (
                <p className="text-sm leading-relaxed text-slate-300">{section.body}</p>
              )}
              {section.items && (
                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
