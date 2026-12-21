import { useEffect, useState } from 'react'
import api, { validationMessage } from '../api/client'
import { useToast } from '../context/ToastContext'
import Modal, { Field } from '../components/Modal'
import {
  Calendar,
  Clock,
  Plus,
  Check,
  X,
  Trash2,
} from '../components/Icons'

/* « 2026-11-04T00:00:00.000000Z » devient « 04/11/2026 » */
function formatDate(value) {
  if (!value) return ''
  const [y, m, d] = String(value).slice(0, 10).split('-')
  return y && m && d ? `${d}/${m}/${y}` : String(value)
}

/* Nom du patient : le serveur envoie « display_name » (patient ou invité) */
function patientName(appt) {
  if (appt.display_name) return appt.display_name
  if (appt.patient) {
    return `${appt.patient.last_name?.toUpperCase() || ''} ${appt.patient.first_name || ''}`.trim()
  }
  return appt.guest_name || appt.patient_name || appt.name || 'Patient non renseigné'
}

function patientContact(appt) {
  return (
    appt.patient?.phone ||
    appt.guest_phone ||
    appt.patient_phone ||
    appt.phone ||
    appt.patient?.email ||
    appt.guest_email ||
    appt.email ||
    ''
  )
}

/* Nom du parent pour une demande en ligne */
function requestName(req) {
  return req.name || `${req.first_name || ''} ${req.last_name || ''}`.trim() || 'Parent'
}

const STATUS_LABELS = {
  confirmed: 'Confirmé',
  pending: 'En attente',
  scheduled: 'Planifié',
  completed: 'Terminé',
  cancelled: 'Annulé',
}

function StatusBadge({ status }) {
  const classes = {
    confirmed: 'badge-success',
    pending: 'badge-warning',
    scheduled: 'badge-info',
    completed: 'badge-info',
    cancelled: 'badge-danger',
  }

  return (
    <span className={`badge ${classes[status] || 'badge-secondary'}`}>
      {STATUS_LABELS[status] || status || 'Non défini'}
    </span>
  )
}

const localToday = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10)

export default function Appointments() {
  const { addToast } = useToast()
  const [appointments, setAppointments] = useState([])
  const [requests, setRequests] = useState([])
  const [patients, setPatients] = useState([])
  const [activeTab, setActiveTab] = useState('agenda')
  const [loading, setLoading] = useState(true)

  // Suppression (fenêtre de confirmation)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Filters
  const [dateFilter, setDateFilter] = useState('all') // 'today', 'all'
  const [statusFilter, setStatusFilter] = useState('all')

  // Create appointment modal
  const [openModal, setOpenModal] = useState(false)
  const todayStr = localToday()
  const [form, setForm] = useState({
    patient_id: '',
    patient_name: '',
    patient_phone: '',
    date: todayStr,
    time: '09:30',
    reason: 'Consultation pédiatrique',
    status: 'confirmed',
    notes: '',
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  function loadData() {
    setLoading(true)
    Promise.all([
      api.get('/appointments'),
      api.get('/appointment-requests'),
      api.get('/patients'),
    ])
      .then(([apptsRes, reqsRes, patsRes]) => {
        setAppointments(apptsRes.data)
        setRequests(reqsRes.data)
        setPatients(patsRes.data.data || patsRes.data || [])
      })
      .catch(() => addToast('Erreur lors du chargement des rendez-vous', 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  async function handleConfirmRequest(id) {
    try {
      await api.post(`/appointment-requests/${id}/confirm`)
      addToast('Demande confirmée et rendez-vous planifié !', 'success')
      loadData()
    } catch {
      addToast('Erreur lors de la confirmation.', 'error')
    }
  }

  async function handleRefuseRequest(id) {
    try {
      await api.post(`/appointment-requests/${id}/refuse`)
      addToast('Demande refusée.', 'info')
      loadData()
    } catch {
      addToast('Erreur lors du refus.', 'error')
    }
  }

  async function handleUpdateStatus(apptId, newStatus) {
    try {
      await api.put(`/appointments/${apptId}`, { status: newStatus })
      addToast(`Statut mis à jour : ${STATUS_LABELS[newStatus] || newStatus}`, 'success')
      loadData()
    } catch {
      addToast('Erreur lors de la mise à jour du statut', 'error')
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await api.delete(`/appointments/${deleteTarget.id}`)

      // Diagnostic : le serveur dit « supprimé » mais la ligne existe encore
      if (res.data?.still_exists) {
        addToast(
          `Le serveur répond OK mais le rendez-vous existe encore (base utilisée : ${res.data.database}).`,
          'error'
        )
        setDeleteTarget(null)
        loadData()
        return
      }

      addToast(
        res.data?.database
          ? `Rendez-vous supprimé (base : ${res.data.database}).`
          : 'Rendez-vous supprimé.',
        'success'
      )
      setDeleteTarget(null)
      loadData()
    } catch (err) {
      const status = err?.response?.status
      const message = err?.response?.data?.message
      addToast(
        'Suppression impossible' +
          (status ? ` (erreur ${status})` : '') +
          (message ? ` : ${message}` : ''),
        'error'
      )
    } finally {
      setDeleting(false)
    }
  }

  async function handleSaveAppointment(e) {
    e.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      await api.post('/appointments', form)
      addToast('Rendez-vous planifié avec succès', 'success')
      setOpenModal(false)
      loadData()
    } catch (err) {
      setFormError(validationMessage(err))
    } finally {
      setSaving(false)
    }
  }

  function handlePatientSelect(patientId) {
    if (!patientId) {
      setForm({ ...form, patient_id: '', patient_name: '', patient_phone: '' })
      return
    }
    const p = patients.find((pat) => String(pat.id) === String(patientId))
    if (p) {
      setForm({
        ...form,
        patient_id: p.id,
        patient_name: `${p.last_name?.toUpperCase()} ${p.first_name}`,
        patient_phone: p.phone || '',
      })
    }
  }

  // Filter appointments
  const filteredAppointments = appointments.filter((a) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false
    if (dateFilter === 'today') {
      return String(a.date).slice(0, 10) === todayStr
    }
    return true
  })

  const pendingRequests = requests.filter((r) => r.status === 'pending')

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: '2.99rem', fontWeight: 800, color: '#f78282', fontFamily: 'Caveat, Segoe Script, cursive' }}>
            Rendez-vous & Agenda
          </h1>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setFormError('')
            setForm({
              patient_id: '',
              patient_name: '',
              patient_phone: '',
              date: todayStr,
              time: '10:00',
              reason: 'Consultation pédiatrique',
              status: 'confirmed',
              notes: '',
            })
            setOpenModal(true)
          }}
        >
          <Plus size={18} /> Nouveau Rendez-vous
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid var(--border)', marginBottom: 24 }}>
        <button
          type="button"
          onClick={() => setActiveTab('agenda')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 20px',
            border: 'none',
            background: 'transparent',
            fontSize: '0.95rem',
            fontWeight: activeTab === 'agenda' ? 700 : 500,
            color: activeTab === 'agenda' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'agenda' ? '3px solid var(--primary)' : '3px solid transparent',
            cursor: 'pointer',
          }}
        >
          <Calendar size={18} />
          <span>Agenda des Consultations ({appointments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('requests')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 20px',
            border: 'none',
            background: 'transparent',
            fontSize: '0.95rem',
            fontWeight: activeTab === 'requests' ? 700 : 500,
            color: activeTab === 'requests' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'requests' ? '3px solid var(--primary)' : '3px solid transparent',
            cursor: 'pointer',
          }}
        >
          <Clock size={18} />
          <span>Demandes en ligne reçues</span>
          {pendingRequests.length > 0 && (
            <span className="badge badge-warning" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>
              {pendingRequests.length} à traiter
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: Agenda */}
      {activeTab === 'agenda' && (
        <div>
          {/* Filter tools */}
          <div className="card" style={{ padding: '14px 18px', marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Période :</span>
                <button
                  type="button"
                  className={`btn btn-sm ${dateFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setDateFilter('all')}
                >
                  Tous les jours
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${dateFilter === 'today' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setDateFilter('today')}
                >
                  Aujourd'hui ({formatDate(todayStr)})
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Statut :</span>
                <select
                  className="form-control form-select"
                  style={{ width: 140, padding: '6px 12px', fontSize: '0.85rem' }}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">Tous</option>
                  <option value="confirmed">Confirmés</option>
                  <option value="pending">En attente</option>
                  <option value="scheduled">Planifiés</option>
                  <option value="completed">Terminés</option>
                  <option value="cancelled">Annulés</option>
                </select>
              </div>
            </div>
          </div>

          {/* Appointments Table */}
          <div className="card">
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date & Heure</th>
                    <th>Patient</th>
                    <th>Motif</th>
                    <th>Statut</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((appt) => (
                    <tr key={appt.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {appt.time?.slice(0, 5)}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {formatDate(appt.date)}
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 700 }}>{patientName(appt)}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {patientContact(appt)}
                        </div>
                      </td>

                      <td>{appt.reason || 'Consultation pédiatrique'}</td>

                      <td>
                        <StatusBadge status={appt.status} />
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 8 }}>
                          {appt.status !== 'completed' && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              title="Marquer comme terminé"
                              onClick={() => handleUpdateStatus(appt.id, 'completed')}
                            >
                              <Check size={14} /> Terminé
                            </button>
                          )}
                          {appt.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ color: 'var(--danger)' }}
                              title="Annuler le rendez-vous"
                              onClick={() => handleUpdateStatus(appt.id, 'cancelled')}
                            >
                              <X size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            title="Supprimer"
                            onClick={() => setDeleteTarget(appt)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredAppointments.length === 0 && !loading && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                        Aucun rendez-vous ne correspond à vos filtres.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Online Requests */}
      {activeTab === 'requests' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {requests.map((req) => (
            <div
              key={req.id}
              className="card"
              style={{
                borderLeft: req.status === 'pending' ? '4px solid var(--warning)' : '4px solid var(--border)',
                background: req.status === 'pending' ? '#fffaf8' : '#ffffff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={`badge ${req.status === 'pending' ? 'badge-warning' : req.status === 'confirmed' ? 'badge-success' : 'badge-danger'}`}>
                      {req.status === 'pending' ? 'En attente de confirmation' : req.status === 'confirmed' ? 'Confirmé' : 'Refusé'}
                    </span>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
                      {requestName(req)}
                    </h3>
                  </div>

                  <div style={{ display: 'flex', gap: 18, color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 8, flexWrap: 'wrap' }}>
                    <span>
                      Créneau souhaité :{' '}
                      <strong>{formatDate(req.preferred_date || req.requested_date)}</strong> à{' '}
                      <strong>
                        {(req.preferred_time || req.requested_time || 'Libre').toString().slice(0, 5)}
                      </strong>
                    </span>
                    {req.phone && <span>{req.phone}</span>}
                    {req.email && <span>✉ {req.email}</span>}
                  </div>

                  <div style={{ marginTop: 12, fontSize: '0.92rem' }}>
                    <strong>Motif : </strong>
                    <span>{req.reason || 'Consultation pédiatrique'}</span>
                  </div>

                  {req.notes && (
                    <div style={{ marginTop: 6, fontSize: '0.85rem', color: 'var(--text-muted)', whiteSpace: 'pre-line' }}>
                      <strong>Remarque du parent : </strong> {req.notes}
                    </div>
                  )}
                </div>

                {req.status === 'pending' && (
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-success"
                      onClick={() => handleConfirmRequest(req.id)}
                    >
                      <Check size={16} /> Confirmer & Ajouter à l'agenda
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleRefuseRequest(req.id)}
                    >
                      <X size={16} /> Refuser
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {requests.length === 0 && (
            <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
              Aucune demande reçue en ligne pour le moment.
            </div>
          )}
        </div>
      )}

      {/* Modal: New Appointment */}
      {openModal && (
        <Modal
          title="Planifier un rendez-vous"
          onClose={() => setOpenModal(false)}
          maxWidth="640px"
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setOpenModal(false)}
              >
                Annuler
              </button>
              <button
                type="submit"
                form="appointmentForm"
                disabled={saving}
                className="btn btn-primary"
              >
                {saving ? 'Enregistrement…' : 'Confirmer le rendez-vous'}
              </button>
            </>
          }
        >
          {formError && (
            <div
              style={{
                padding: '10px 14px',
                background: '#fdecea',
                color: '#b3261e',
                borderRadius: 12,
                marginBottom: 16,
                fontSize: '0.88rem',
              }}
            >
              {formError}
            </div>
          )}

          <form id="appointmentForm" onSubmit={handleSaveAppointment}>
            <Field label="Sélectionner un enfant déjà enregistré (optionnel)">
              <select
                className="form-control form-select"
                value={form.patient_id}
                onChange={(e) => handlePatientSelect(e.target.value)}
              >
                <option value="">Nouveau patient / Non enregistré</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.last_name?.toUpperCase()} {p.first_name} ({p.phone || 'Sans tel'})
                  </option>
                ))}
              </select>
            </Field>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Field label="Nom complet du patient" required>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ex: Lina Benali"
                  value={form.patient_name}
                  onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                />
              </Field>

              <Field label="Numéro de téléphone du parent">
                <input
                  type="tel"
                  className="form-control"
                  placeholder="Ex: 06 12 34 56 78"
                  value={form.patient_phone}
                  onChange={(e) => setForm({ ...form, patient_phone: e.target.value })}
                />
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Field label="Date" required>
                <input
                  type="date"
                  required
                  className="form-control"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </Field>

              <Field label="Heure du rendez-vous" required>
                <input
                  type="time"
                  required
                  className="form-control"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                />
              </Field>
            </div>

            <Field label="Motif de la consultation" required>
              <input
                type="text"
                required
                className="form-control"
                placeholder="Ex: Consultation pédiatrique, Vaccination, Suivi de croissance..."
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
              />
            </Field>

            <Field label="Notes complémentaires (facultatif)">
              <textarea
                rows={2}
                className="form-control"
                placeholder="Remarques particulières..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </Field>
          </form>
        </Modal>
      )}
      {/* Modal: confirmation de suppression */}
      {deleteTarget && (
        <Modal
          title="Supprimer le rendez-vous"
          onClose={() => setDeleteTarget(null)}
          maxWidth="460px"
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={deleting}
                onClick={confirmDelete}
              >
                {deleting ? 'Suppression…' : 'Oui, supprimer'}
              </button>
            </>
          }
        >
          <p style={{ lineHeight: 1.7, color: 'var(--text-muted)' }}>
            Voulez-vous vraiment supprimer le rendez-vous de{' '}
            <strong style={{ color: 'var(--text-main)' }}>{patientName(deleteTarget)}</strong>{' '}
            du <strong>{formatDate(deleteTarget.date)}</strong> à{' '}
            <strong>{deleteTarget.time?.slice(0, 5)}</strong> ? Cette action est
            définitive.
          </p>
        </Modal>
      )}
    </div>
  )
}