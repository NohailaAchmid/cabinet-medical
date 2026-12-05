import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  UserRound,
  Phone,
  Mail,
  Baby,
  CalendarDays,
  Clock,
  Heart,
  ChevronDown,
  Send,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  MapPin
} from 'lucide-react'
import api, { validationMessage } from '../api/client'
import './Book.css'

const logoImage = '/images/logo-dr-massilia.png'

const MOTIFS = [
  'Consultation pédiatrique',
  'Suivi de croissance',
  'Vaccination',
  'Nouveau-né / Néonatologie',
  'Autre motif'
]

const todayISO = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10)

const EMPTY_FORM = () => ({
  name: '',
  email: '',
  phone: '',
  child: '',
  birth: '',
  preferred_date: todayISO(),
  preferred_time: '',
  reason: '',
  notes: ''
})

export default function Book() {
  const location = useLocation()
  const navigate = useNavigate()

  const [cabinet, setCabinet] = useState(null)
  const [slots, setSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)

  // Confirmation : reçue depuis l'accueil, ou créée ici après l'envoi
  const [confirmation, setConfirmation] = useState(
    location.state?.confirmation || null
  )

  function update(key) {
    return (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  // Informations du cabinet
  useEffect(() => {
    api.get('/public/cabinet')
      .then((res) => setCabinet(res.data.cabinet))
      .catch(() => {})
  }, [])

  // Créneaux libres selon la date choisie
  useEffect(() => {
    if (!form.preferred_date) return

    let cancelled = false
    setLoadingSlots(true)
    setSlots([])

    api.get(`/public/slots?date=${form.preferred_date}`)
      .then((res) => {
        if (cancelled) return

        const available = Array.isArray(res.data)
          ? res.data.filter(
              (s) => s && typeof s.time === 'string' && s.available === true
            )
          : []

        setSlots(available)
        setForm((f) => ({
          ...f,
          preferred_time: available.some((s) => s.time === f.preferred_time)
            ? f.preferred_time
            : available[0]?.time || ''
        }))
      })
      .catch(() => {
        if (!cancelled) {
          setSlots([])
          setForm((f) => ({ ...f, preferred_time: '' }))
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false)
      })

    return () => {
      cancelled = true
    }
  }, [form.preferred_date])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.child.trim()) {
      setError('Merci de saisir le nom de l\'enfant.')
      return
    }

    if (form.name.trim().split(/\s+/).length < 2) {
      setError('Merci de saisir le prénom et le nom du parent.')
      return
    }

    setSubmitting(true)

    const notes =
      `Enfant : ${form.child.trim()}` +
      (form.birth ? ` — né(e) le ${form.birth}` : '') +
      (form.notes.trim() ? `\n${form.notes.trim()}` : '')

    try {
      // Le serveur attend le prénom et le nom séparément
      const parts = form.name.trim().split(/\s+/)

      await api.post('/public/appointment-requests', {
        first_name: parts[0],
        last_name: parts.slice(1).join(' '),
        email: form.email,
        phone: form.phone,
        requested_date: form.preferred_date,
        requested_time: form.preferred_time,
        reason: form.reason,
        notes
      })

      setConfirmation({
        name: form.name,
        phone: form.phone,
        email: form.email,
        child: form.child.trim(),
        reason: form.reason,
        date: form.preferred_date,
        time: form.preferred_time
      })
    } catch (err) {
      const errors = err?.response?.data?.errors
      setError(
        errors
          ? 'Champs refusés par le serveur : ' + Object.keys(errors).join(', ')
          : validationMessage(err)
      )
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setConfirmation(null)
    setError('')
    setForm(EMPTY_FORM())
    // efface la confirmation gardée dans l'historique
    navigate('/rendez-vous', { replace: true, state: null })
  }

  const address = cabinet?.address || 'Rue des Forces Armées Royales, Rue 12, immeuble 1, 1er étage'
  const city = cabinet?.city || 'Nador'

  return (
    <div className="bk-page">

      {/* HEADER */}
     

      <main className="bk-main">

        <Heart className="bk-heart bk-heart-blue" size={40} strokeWidth={1.7} />
        <Heart className="bk-heart bk-heart-coral" size={44} strokeWidth={1.7} />

        {confirmation ? (

          /* ================= CONFIRMATION ================= */
          <section className="bk-card bk-done">

            <div className="bk-done-icon">
              <CheckCircle2 size={44} strokeWidth={1.8} />
            </div>

            <span className="bk-chip">Demande enregistrée avec succès</span>

            <h1>Merci, {confirmation.name} !</h1>

            <p className="bk-done-text">
              Votre demande de rendez-vous pour le{' '}
              <strong>{confirmation.date}</strong> à{' '}
              <strong>{confirmation.time || 'l\'heure convenue'}</strong> a été
              transmise au cabinet. Le cabinet vous confirmera l'horaire par
              téléphone ou par e-mail.
            </p>

            <div className="bk-summary">
              <h2>Rappel de votre demande</h2>

              <div><UserRound size={17} /><span><b>Parent :</b> {confirmation.name}</span></div>
              {confirmation.child && (
                <div><Baby size={17} /><span><b>Enfant :</b> {confirmation.child}</span></div>
              )}
              <div>
                <Phone size={17} />
                <span>
                  <b>Contact :</b> {confirmation.phone}
                  {confirmation.email ? ` (${confirmation.email})` : ''}
                </span>
              </div>
              <div><Heart size={17} /><span><b>Motif :</b> {confirmation.reason}</span></div>
              <div><MapPin size={17} /><span><b>Lieu :</b> {address}, {city}</span></div>
            </div>

            <div className="bk-done-actions">
              <Link to="/" className="bk-btn bk-btn-coral">
                Retour à l'accueil
              </Link>
              <button type="button" className="bk-btn bk-btn-outline" onClick={resetForm}>
                Prendre un autre rendez-vous
              </button>
            </div>
          </section>

        ) : (

          /* ================= FORMULAIRE ================= */
          <section className="bk-card">

            <span className="bk-chip">Réservation en ligne</span>
            <h1>Prendre rendez-vous</h1>
            <p className="bk-lead">
              Remplissez le formulaire : le cabinet vous confirme l'horaire
              rapidement.
            </p>

            {error && (
              <div className="bk-error" role="alert">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>

              <div className="bk-grid">

                <label className="bk-field">
                  <UserRound />
                  <input
                    type="text"
                    required
                    placeholder="Nom et prénom du parent *"
                    value={form.name}
                    onChange={update('name')}
                    autoComplete="name"
                  />
                </label>

                <label className="bk-field">
                  <Phone />
                  <input
                    type="tel"
                    required
                    placeholder="Téléphone *"
                    value={form.phone}
                    onChange={update('phone')}
                    autoComplete="tel"
                  />
                </label>

                <label className="bk-field">
                  <Mail />
                  <input
                    type="email"
                    placeholder="Adresse e-mail (facultatif)"
                    value={form.email}
                    onChange={update('email')}
                    autoComplete="email"
                  />
                </label>

                <label className="bk-field">
                  <Baby />
                  <input
                    type="text"
                    required
                    placeholder="Nom de l'enfant *"
                    value={form.child}
                    onChange={update('child')}
                  />
                </label>

                <label className="bk-field">
                  <CalendarDays />
                  <span className="bk-field-label">Date de naissance</span>
                  <input
                    type="date"
                    value={form.birth}
                    onChange={update('birth')}
                    max={todayISO()}
                    aria-label="Date de naissance de l'enfant"
                  />
                </label>

                <label className="bk-field">
                  <Heart />
                  <select
                    required
                    value={form.reason}
                    onChange={update('reason')}
                    className={form.reason ? '' : 'is-empty'}
                    aria-label="Motif de la consultation"
                  >
                    <option value="">Motif de la consultation *</option>
                    {MOTIFS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <ChevronDown className="bk-chevron" />
                </label>

                <label className="bk-field">
                  <CalendarDays />
                  <span className="bk-field-label">Date souhaitée *</span>
                  <input
                    type="date"
                    required
                    min={todayISO()}
                    value={form.preferred_date}
                    onChange={update('preferred_date')}
                    aria-label="Date souhaitée"
                  />
                </label>

                <label className="bk-field">
                  <Clock />
                  <select
                    required
                    value={form.preferred_time}
                    onChange={update('preferred_time')}
                    disabled={loadingSlots || slots.length === 0}
                    className={form.preferred_time ? '' : 'is-empty'}
                    aria-label="Créneau horaire disponible"
                  >
                    {loadingSlots ? (
                      <option value="">Chargement des créneaux…</option>
                    ) : slots.length === 0 ? (
                      <option value="">Aucun créneau libre ce jour</option>
                    ) : (
                      slots.map((s) => (
                        <option key={s.time} value={s.time}>{s.time}</option>
                      ))
                    )}
                  </select>
                  <ChevronDown className="bk-chevron" />
                </label>

              </div>

              <label className="bk-field bk-field-area">
                <textarea
                  rows={3}
                  placeholder="Précisions ou symptômes (facultatif)"
                  value={form.notes}
                  onChange={update('notes')}
                />
              </label>

              <div className="bk-actions">
                <Link to="/" className="bk-btn bk-btn-ghost">
                  Annuler
                </Link>

                <button
                  type="submit"
                  className="bk-btn bk-btn-coral"
                  disabled={
                    submitting ||
                    loadingSlots ||
                    slots.length === 0 ||
                    !form.preferred_time
                  }
                >
                  <Send size={20} />
                  {submitting ? 'Envoi en cours…' : 'Envoyer ma demande'}
                </button>
              </div>

            </form>
          </section>

        )}
      </main>

      <svg
        className="bk-wave"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 62 C 220 18, 430 104, 700 58 C 960 14, 1200 96, 1440 44 L1440 120 L0 120 Z"
          fill="#dcebff"
          opacity=".7"
        />
        <path
          d="M0 84 C 260 40, 470 112, 740 76 C 1000 40, 1220 108, 1440 70 L1440 120 L0 120 Z"
          fill="#eaf3ff"
        />
      </svg>

    </div>
  )
}