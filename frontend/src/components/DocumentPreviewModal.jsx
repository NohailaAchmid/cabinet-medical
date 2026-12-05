
import { useState, useEffect } from 'react'
import Modal from './Modal'
import { Printer, Download, Stethoscope, ShieldCheck } from './Icons'
import api, { downloadPdf } from '../api/client'

export default function DocumentPreviewModal({ type, document, onClose }) {
  const [cabinet, setCabinet] = useState(null)

  useEffect(() => {
    api.get('/cabinet')
      .then(res => setCabinet(res.data))
      .catch(() => {})
  }, [])

  if (!document) return null

  const patient = document.patient || {}
  const doctor = cabinet?.doctor_name || 'Dr Massilia Bouhmidi'
  const specialty = cabinet?.specialty || 'Pédiatre & Néonatologue'
  const clinic = cabinet?.name || 'Cabinet de Pédiatrie & Néonatologie'

  // Format français des dates sans afficher le format ISO
  const formatDate = (value) => {
    if (!value) return 'Non renseignée'

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value

    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC'
    })
  }

  // Heure locale de génération du document
  const generatedAt = new Date()
  const generationDate = generatedAt.toLocaleDateString('fr-FR')
  const generationTime = generatedAt.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit'
  })

  const dateFormatted = formatDate(
    document.prescribed_at || document.issued_at || generatedAt
  )

  const handlePrint = () => window.print()

  const handleDownload = () => {
    if (type === 'prescription') {
      downloadPdf(`/prescriptions/${document.id}/pdf`, `ordonnance-${document.id}.pdf`)
    } else if (type === 'certificate') {
      downloadPdf(`/certificates/${document.id}/pdf`, `certificat-${document.id}.pdf`)
    } else if (type === 'radiology') {
      downloadPdf(`/radiology-requests/${document.id}/pdf`, `demande-radio-${document.id}.pdf`)
    }
  }

  const title =
    type === 'prescription' ? 'ORDONNANCE MÉDICALE' :
    type === 'certificate' ? (document.title || 'CERTIFICAT MÉDICAL') :
    'DEMANDE D’EXAMEN RADIOLOGIQUE'

  return (
    <Modal
      title="Aperçu officiel du document médical"
      onClose={onClose}
      maxWidth="840px"
      footer={
        <>
          <button type="button" className="btn btn-secondary no-print" onClick={onClose}>
            Fermer
          </button>
          <button type="button" className="btn btn-outline no-print" onClick={handlePrint}>
            <Printer size={16} /> Imprimer
          </button>
          <button type="button" className="btn btn-primary no-print" onClick={handleDownload}>
            <Download size={16} /> Télécharger PDF
          </button>
        </>
      }
    >
      <div className="doc-sheet">

        {/* En-tête professionnel */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 20,
          paddingBottom: 22,
          borderBottom: '2px solid #2563eb'
        }}>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {cabinet?.logo_url ? (
                <img
                  src={cabinet.logo_url}
                  alt="Logo du cabinet"
                  style={{
                    width: 65,
                    height: 65,
                    objectFit: 'contain',
                    borderRadius: 12
                  }}
                />
              ) : (
                <div className="nav-brand-logo">
                  <Stethoscope size={28} />
                </div>
              )}

              <div>
                <h2 style={{
                  color: '#174f98',
                  margin: 0,
                  fontSize: '1.3rem',
                  fontWeight: 800
                }}>
                  {doctor}
                </h2>
                <div style={{
                  color: '#ff806d',
                  fontWeight: 700,
                  marginTop: 4
                }}>
                  {specialty}
                </div>
              </div>
            </div>

            <div style={{
              fontSize: '0.75rem',
              color: '#64748b',
              marginTop: 12
            }}>
              Cabinet médical • Dossier médical pédiatrique
            </div>
          </div>

          <div style={{
            textAlign: 'right',
            fontSize: '0.8rem',
            lineHeight: 1.8,
            color: '#64748b'
          }}>
            <strong style={{ color: '#174f98', fontSize: '0.95rem' }}>
              {clinic}
            </strong>
            <div>{cabinet?.address || ''}</div>
            <div>
              {cabinet?.postal_code} {cabinet?.city || 'Nador'}
            </div>
            <div>Tél : {cabinet?.phone || ''}</div>
            <div>E-mail : {cabinet?.email || ''}</div>
          </div>
        </div>

        {/* Informations patient */}
        <div style={{
          marginTop: 22,
          padding: 18,
          background: '#f0f6ff',
          border: '1px solid #d7e6fa',
          borderRadius: 12,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 14
        }}>
          <div>
            <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
              PATIENT
            </div>
            <strong style={{ color: '#174f98', fontSize: '1rem' }}>
              {patient.last_name?.toUpperCase()} {patient.first_name}
            </strong>

            {patient.birth_date && (
              <div style={{ fontSize: '0.82rem', marginTop: 5 }}>
                Né(e) le : {formatDate(patient.birth_date)}
              </div>
            )}

            {patient.blood_type && (
              <div style={{
                display: 'inline-block',
                marginTop: 7,
                padding: '4px 10px',
                background: '#fff',
                borderRadius: 20,
                color: '#e35d65',
                fontWeight: 700,
                fontSize: '0.75rem'
              }}>
                {patient.blood_type}
              </div>
            )}
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
              DATE DU DOCUMENT
            </div>
            <strong style={{ color: '#174f98' }}>
              {dateFormatted}
            </strong>
            <div style={{ marginTop: 6, fontSize: '0.82rem' }}>
              Généré à {generationTime}
            </div>
          </div>
        </div>

        {/* Titre */}
        <div style={{
          textAlign: 'center',
          margin: '30px 0',
          color: '#174f98',
          fontSize: '1.35rem',
          fontWeight: 800,
          letterSpacing: '1px'
        }}>
          {title}
        </div>

        {/* Contenu de l'ordonnance */}
        <div className="doc-sheet-body">

          {type === 'prescription' && (
            <>
              {(document.items || []).map((item, idx) => (
                <div key={item.id || idx} className="doc-item-row">
                  <div className="doc-item-name">
                    {idx + 1}. {item.medication_name}
                    {item.dosage && ` — ${item.dosage}`}
                  </div>

                  <div className="doc-item-posology">
                    Posologie : <strong>{item.posology || 'À compléter par le médecin'}</strong>
                  </div>

                  {item.duration && (
                    <div className="doc-item-sub">
                      Durée : <strong>{item.duration}</strong>
                    </div>
                  )}

                  {item.quantity && (
                    <div className="doc-item-sub">
                      Quantité : {item.quantity}
                    </div>
                  )}
                </div>
              ))}

              {document.notes && (
                <div style={{
                  marginTop: 25,
                  padding: 16,
                  background: '#f8fafc',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0'
                }}>
                  <strong>Conseils et précautions</strong>
                  <p>{document.notes}</p>
                </div>
              )}
            </>
          )}

          {type === 'certificate' && (
            <div style={{ lineHeight: 2 }}>
              <p>
                Je soussigné(e), <strong>{doctor}</strong>, certifie avoir examiné ce jour
                le/la patient(e) <strong>
                  {patient.last_name?.toUpperCase()} {patient.first_name}
                </strong>.
              </p>
              <div style={{
                padding: 20,
                background: '#f0f6ff',
                borderLeft: '4px solid #2563eb',
                borderRadius: 8
              }}>
                {document.content || document.reason}
              </div>
            </div>
          )}

          {type === 'radiology' && (
            <div style={{ lineHeight: 1.9 }}>
              <p>
                Prière de réaliser pour le patient
                <strong> {patient.last_name?.toUpperCase()} {patient.first_name}</strong>
                {' '}l'examen suivant :
              </p>
              <h3 style={{ color: '#174f98' }}>
                {document.exam_type || 'Examen radiologique'}
              </h3>
              <strong>Indication clinique :</strong>
              <p>{document.clinical_indication || document.indication}</p>
            </div>
          )}

        </div>

        {/* Pied de page */}
        <div style={{
          marginTop: 60,
          paddingTop: 20,
          borderTop: '1px solid #dbeafe',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 20
        }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: '#174f98',
              fontWeight: 700
            }}>
              <ShieldCheck size={16} color="#10b981" />
              Document médical
            </div>
            <div>Émis le {generationDate} à {generationTime}</div>
            <div>{clinic}</div>
          </div>

          <div style={{ textAlign: 'center', minWidth: 180 }}>
            <div style={{
              fontSize: '0.85rem',
              fontWeight: 700,
              color: '#174f98',
              marginBottom: 12
            }}>
              Signature et cachet du médecin
            </div>

            <div className="doc-stamp-box">
              <strong style={{ color: '#174f98' }}>{doctor}</strong>
              <div>{specialty}</div>
              <div style={{ fontSize: '0.75rem', marginTop: 5 }}>
                {cabinet?.city || 'Nador'}
              </div>
            </div>
          </div>
        </div>

      </div>
    </Modal>
  )
}
