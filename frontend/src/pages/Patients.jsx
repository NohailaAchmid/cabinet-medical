import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { validationMessage } from '../api/client'
import { useToast } from '../context/ToastContext'
import Modal, { Field } from '../components/Modal'
import {
  Search,
  Plus,
  Trash2,
  Eye,
} from '../components/Icons'

const initialForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  birth_date: '',
  gender: 'M',
  blood_type: '',
  address: '',
  city: 'Nador',
  medical_history: '',
  allergies: '',
}

/* M / F deviennent Garçon / Fille */
function genderLabel(value) {
  const v = String(value || '').toLowerCase()
  if (['f', 'female', 'femme', 'fille'].includes(v)) return 'Fille'
  if (['m', 'male', 'homme', 'garçon', 'garcon'].includes(v)) return 'Garçon'
  return value || '—'
}

function isGirl(value) {
  return genderLabel(value) === 'Fille'
}

/* « 2026-11-04T00:00:00.000000Z » devient « 2026-11-04 » (pour le champ date) */
function dateOnly(value) {
  return value ? String(value).slice(0, 10) : ''
}

/* « 2026-11-04T00:00:00.000000Z » devient « 04/11/2026 » */
function formatDate(value) {
  if (!value) return ''
  const [y, m, d] = dateOnly(value).split('-')
  return y && m && d ? `${d}/${m}/${y}` : String(value)
}

/* Âge lisible : « 3 ans », « 8 mois », « Nouveau-né » */
function ageLabel(value) {
  if (!value) return ''
  const birth = new Date(dateOnly(value))
  if (isNaN(birth)) return ''
  const now = new Date()
  let months =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    now.getMonth() - birth.getMonth()
  if (now.getDate() < birth.getDate()) months -= 1
  if (months < 0) return ''
  if (months < 1) return 'Nouveau-né'
  if (months < 24) return `${months} mois`
  const years = Math.floor(months / 12)
  const rest = months % 12
  return rest > 0 && years < 5 ? `${years} ans ${rest} mois` : `${years} ans`
}

export default function Patients() {
  const { addToast } = useToast()
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [bloodFilter, setBloodFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [openModal, setOpenModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState(null)
  const [form, setForm] = useState(initialForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Suppression (fenêtre de confirmation dans la page)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  function loadPatients() {
    setLoading(true)
    api.get(`/patients?search=${encodeURIComponent(search)}`)
      .then((res) => {
        setPatients(res.data.data || res.data || [])
      })
      .catch(() => addToast('Erreur lors du chargement des dossiers', 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      loadPatients()
    }, 250)
    return () => clearTimeout(delayDebounce)
  }, [search])

  function handleOpenCreate() {
    setEditingPatient(null)
    setForm(initialForm)
    setFormError('')
    setOpenModal(true)
  }

  function handleOpenEdit(patient) {
    setEditingPatient(patient)
    setForm({
      first_name: patient.first_name || '',
      last_name: patient.last_name || '',
      email: patient.email || '',
      phone: patient.phone || '',
      birth_date: dateOnly(patient.birth_date),
      gender: patient.gender || 'M',
      blood_type: patient.blood_type || '',
      address: patient.address || '',
      city: patient.city || 'Nador',
      medical_history: patient.medical_history || '',
      allergies: patient.allergies || '',
    })
    setFormError('')
    setOpenModal(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      if (editingPatient) {
        await api.put(`/patients/${editingPatient.id}`, form)
        addToast('Dossier mis à jour avec succès', 'success')
      } else {
        await api.post('/patients', form)
        addToast('Nouvel enfant ajouté avec succès', 'success')
      }
      setOpenModal(false)
      loadPatients()
    } catch (err) {
      setFormError(validationMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.delete(`/patients/${deleteTarget.id}`)
      addToast('Dossier supprimé.', 'success')
      setDeleteTarget(null)
      loadPatients()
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

  const filteredPatients = patients.filter((p) => {
    if (!bloodFilter) return true
    return p.blood_type === bloodFilter
  })

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: '2.99rem', fontWeight: 800, color: '#f78282', fontFamily: 'Caveat, Segoe Script, cursive' }}>
            Gestion des Enfants
          </h1>
        </div>

        <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={18} /> Nouvel enfant
        </button>
      </div>

      {/* Search and filters bar */}
      <div className="card" style={{ marginBottom: 24, padding: 18 }}>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            >
              <Search size={18} />
            </div>
            <input
              type="text"
              placeholder="Rechercher par nom, prénom, téléphone, e-mail..."
              className="form-control"
              style={{ paddingLeft: 40 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              Groupe sanguin :
            </span>
            <select
              className="form-control form-select"
              style={{ width: 140 }}
              value={bloodFilter}
              onChange={(e) => setBloodFilter(e.target.value)}
            >
              <option value="">Tous</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
            </select>
          </div>
        </div>
      </div>

      {/* Patients Table */}
      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Enfant</th>
                <th>Sexe / Âge</th>
                <th>Groupe</th>
                <th>Téléphone du parent & E-mail</th>
                <th>Ville</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map((patient) => (
                <tr key={patient.id}>
                  <td>
                    <Link
                      to={`/app/patients/${patient.id}`}
                      style={{ display: 'flex', alignItems: 'center', gap: 12 }}
                    >
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          background: isGirl(patient.gender) ? '#fff0ec' : '#e7f1ff',
                          color: isGirl(patient.gender) ? '#ff806d' : '#1769c4',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '0.85rem',
                          textTransform: 'uppercase',
                        }}
                      >
                        {patient.first_name?.[0]}
                        {patient.last_name?.[0]}
                      </div>
                      <div>
                        <strong style={{ color: '#12427f', fontSize: '0.95rem' }}>
                          {patient.last_name?.toUpperCase()} {patient.first_name}
                        </strong>
                        {patient.allergies && (
                          <div style={{ fontSize: '0.75rem', color: '#dc2626' }}>
                            ⚠ Allergie : {patient.allergies}
                          </div>
                        )}
                      </div>
                    </Link>
                  </td>
                  <td>
                    <span className="badge badge-secondary" style={{ fontSize: '0.78rem' }}>
                      {genderLabel(patient.gender)}
                    </span>
                    {patient.birth_date && (
                      <div
                        style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4, fontWeight: 600 }}
                        title={`Né(e) le ${formatDate(patient.birth_date)}`}
                      >
                        {ageLabel(patient.birth_date)}
                      </div>
                    )}
                  </td>
                  <td>
                    {patient.blood_type ? (
                      <span className="badge badge-danger">{patient.blood_type}</span>
                    ) : (
                      <span style={{ color: 'var(--text-light)' }}>—</span>
                    )}
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{patient.phone || '—'}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {patient.email || ''}
                    </div>
                  </td>
                  <td>{patient.city || 'Nador'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 8 }}>
                      <Link
                        to={`/app/patients/${patient.id}`}
                        className="btn btn-outline btn-sm"
                        title="Ouvrir le dossier médical"
                      >
                        <Eye size={15} /> Dossier
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(patient)}
                        className="btn btn-secondary btn-sm"
                        title="Modifier les coordonnées"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(patient)}
                        className="btn btn-danger btn-sm"
                        title="Supprimer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredPatients.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    Aucun enfant trouvé.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: New / Edit Patient */}
      {openModal && (
        <Modal
          title={editingPatient ? 'Modifier les informations de l\'enfant' : 'Créer un nouveau dossier enfant'}
          onClose={() => setOpenModal(false)}
          maxWidth="700px"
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
                form="patientForm"
                disabled={saving}
                className="btn btn-primary"
              >
                {saving ? 'Enregistrement…' : 'Enregistrer le dossier'}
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

          <form id="patientForm" onSubmit={handleSave}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Field label="Nom de famille" required>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ex: Benali"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </Field>

              <Field label="Prénom" required>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ex: Lina"
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <Field label="Sexe">
                <select
                  className="form-control form-select"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option value="M">Garçon</option>
                  <option value="F">Fille</option>
                </select>
              </Field>

              <Field label="Date de naissance">
                <input
                  type="date"
                  className="form-control"
                  value={form.birth_date}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                />
              </Field>

              <Field label="Groupe sanguin">
                <select
                  className="form-control form-select"
                  value={form.blood_type}
                  onChange={(e) => setForm({ ...form, blood_type: e.target.value })}
                >
                  <option value="">Non déterminé</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Field label="Numéro de téléphone du parent">
                <input
                  type="tel"
                  className="form-control"
                  placeholder="Ex: 06 12 34 56 78"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </Field>

              <Field label="Adresse e-mail du parent">
                <input
                  type="email"
                  className="form-control"
                  placeholder="Ex: parent@domaine.ma"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
              <Field label="Adresse du domicile">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ex: 45 Rue des Lilas"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </Field>

              <Field label="Ville">
                <input
                  type="text"
                  className="form-control"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </Field>
            </div>

            <Field label="Allergies connues">
              <input
                type="text"
                className="form-control"
                placeholder="Ex: Pénicilline, lait de vache, arachides..."
                value={form.allergies}
                onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              />
            </Field>

            <Field label="Antécédents médicaux / chirurgicaux">
              <textarea
                rows={2}
                className="form-control"
                placeholder="Ex: Bronchiolite à 6 mois, naissance prématurée..."
                value={form.medical_history}
                onChange={(e) => setForm({ ...form, medical_history: e.target.value })}
              />
            </Field>
          </form>
        </Modal>
      )}

      {/* Modal: confirmation de suppression */}
      {deleteTarget && (
        <Modal
          title="Supprimer le dossier"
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
            Confirmez-vous la suppression du dossier de{' '}
            <strong style={{ color: 'var(--text-main)' }}>
              {deleteTarget.first_name} {deleteTarget.last_name}
            </strong>{' '}
            ? Cette action est définitive.
          </p>
        </Modal>
      )}
    </div>
  )
}