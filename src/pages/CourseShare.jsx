import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { BackIcon } from '../components/ui/Icon'
import { db } from '../lib/db'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function validateImport(data) {
  if (!data || typeof data !== 'object') return 'Invalid format: must be a JSON object or array.'
  const topics = Array.isArray(data) ? data : [data]
  for (const t of topics) {
    if (!t.name || typeof t.name !== 'string') return 'Each course must have a "name" field.'
    if (!t.level || typeof t.level !== 'string') return 'Each course must have a "level" field.'
  }
  return null
}

// ─── Export Tab ───────────────────────────────────────────────────────────────

function ExportTab() {
  const [topics, setTopics]         = useState([])
  const [selected, setSelected]     = useState(new Set())
  const [jsonOutput, setJsonOutput] = useState('')
  const [copied, setCopied]         = useState(false)
  const textareaRef = useRef(null)

  useEffect(() => {
    db.topics.toArray().then(t => setTopics(t))
  }, [])

  function toggleSelect(id) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
    setJsonOutput('')
  }

  function selectAll() {
    if (selected.size === topics.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(topics.map(t => t.id)))
    }
    setJsonOutput('')
  }

  async function handleExport() {
    if (!selected.size) return
    const chosenTopics = topics.filter(t => selected.has(t.id))
    // Attach lessons for each topic
    const result = await Promise.all(
      chosenTopics.map(async topic => {
        const lessons = await db.lessons.where('topicId').equals(topic.id).toArray()
        return { ...topic, _exportedLessons: lessons }
      })
    )
    const json = JSON.stringify(result, null, 2)
    setJsonOutput(json)
    setTimeout(() => textareaRef.current?.select(), 100)
  }

  async function handleCopy() {
    if (!jsonOutput) return
    try {
      await navigator.clipboard.writeText(jsonOutput)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      textareaRef.current?.select()
      document.execCommand('copy')
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    }
  }

  function handleDownload() {
    if (!jsonOutput) return
    const blob = new Blob([jsonOutput], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `duolearn-courses-${Date.now()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const byteSize  = jsonOutput ? new Blob([jsonOutput]).size : 0
  const allSelected = topics.length > 0 && selected.size === topics.length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Topic list */}
      {topics.length === 0 ? (
        <EmptyState icon="📚" text="No courses found. Create a course first!" />
      ) : (
        <>
          {/* Select All */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>
              {selected.size} of {topics.length} selected
            </span>
            <motion.button
              whileTap={{ scale: 0.93 }}
              onClick={selectAll}
              style={{
                padding: '8px 16px',
                borderRadius: 20,
                border: '1px solid var(--color-border)',
                background: allSelected ? 'var(--color-gold)' : 'var(--color-bg-elevated)',
                color: allSelected ? '#1A1A1A' : 'var(--color-text)',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                minHeight: 44,
              }}
            >
              {allSelected ? '✓ All Selected' : 'Select All'}
            </motion.button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topics.map(topic => {
              const isChecked = selected.has(topic.id)
              const lessonCount = topic.lessonsGenerated || 0
              return (
                <motion.button
                  key={topic.id}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => toggleSelect(topic.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '14px 16px',
                    borderRadius: 16,
                    border: isChecked
                      ? '1.5px solid var(--color-gold)'
                      : '1px solid var(--color-border)',
                    background: isChecked ? 'var(--color-bg-elevated)' : 'var(--color-bg-card)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    minHeight: 44,
                    transition: 'border-color 0.15s, background 0.15s',
                  }}
                >
                  {/* Checkbox */}
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      border: isChecked ? '2px solid var(--color-gold)' : '2px solid var(--color-border)',
                      background: isChecked ? 'var(--color-gold)' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.15s',
                    }}
                  >
                    {isChecked && <span style={{ fontSize: 12, color: '#1A1A1A', fontWeight: 900 }}>✓</span>}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {topic.name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>
                      {topic.level} · {lessonCount} lessons · {topic.language || 'en'}
                    </div>
                  </div>

                  <div style={{ fontSize: 22, flexShrink: 0 }}>
                    {topic.emoji || '📖'}
                  </div>
                </motion.button>
              )
            })}
          </div>

          {/* Export button */}
          <motion.button
            whileTap={{ scale: 0.97, y: 2 }}
            onClick={handleExport}
            disabled={!selected.size}
            style={{
              padding: '15px',
              borderRadius: 16,
              border: 'none',
              background: selected.size
                ? 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))'
                : 'var(--color-bg-elevated)',
              boxShadow: selected.size ? '0 4px 0 var(--color-gold-pressed)' : 'none',
              color: selected.size ? '#1A1A1A' : 'var(--color-text-muted)',
              fontWeight: 800,
              fontSize: 15,
              cursor: selected.size ? 'pointer' : 'default',
              opacity: selected.size ? 1 : 0.5,
              minHeight: 44,
              transition: 'opacity 0.2s',
            }}
          >
            Export {selected.size || ''} Course{selected.size !== 1 ? 's' : ''} →
          </motion.button>
        </>
      )}

      {/* Output area */}
      <AnimatePresence>
        {jsonOutput && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
          >
            {/* Size badge */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                📦 File size: <strong style={{ color: 'var(--color-text)' }}>{formatBytes(byteSize)}</strong>
              </span>
            </div>

            <textarea
              ref={textareaRef}
              readOnly
              value={jsonOutput}
              style={{
                fontSize: 12,
                fontFamily: 'monospace',
                padding: 14,
                borderRadius: 14,
                border: '1px solid var(--color-border)',
                background: 'var(--color-bg-elevated)',
                color: 'var(--color-text-secondary)',
                resize: 'none',
                height: 160,
                outline: 'none',
                lineHeight: 1.5,
              }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {/* Copy */}
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleCopy}
                style={{
                  padding: '13px',
                  borderRadius: 14,
                  border: '1.5px solid var(--color-border)',
                  background: copied ? 'var(--color-green)' : 'var(--color-bg-elevated)',
                  color: copied ? '#fff' : 'var(--color-text)',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                  minHeight: 44,
                  transition: 'background 0.2s, color 0.2s',
                }}
              >
                {copied ? '✓ Copied!' : '📋 Copy'}
              </motion.button>

              {/* Download */}
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleDownload}
                style={{
                  padding: '13px',
                  borderRadius: 14,
                  border: '1.5px solid var(--color-border)',
                  background: 'var(--color-bg-elevated)',
                  color: 'var(--color-text)',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                  minHeight: 44,
                }}
              >
                ⬇ Download
              </motion.button>
            </div>

            {/* Warning */}
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'rgba(255,193,7,0.08)',
                border: '1px solid rgba(255,193,7,0.25)',
                fontSize: 12,
                color: 'var(--color-text-secondary)',
                lineHeight: 1.5,
              }}
            >
              ⚠️ Share only with trusted people — courses contain your API-generated content.
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Import Tab ───────────────────────────────────────────────────────────────

function ImportTab() {
  const navigate = useNavigate()
  const fileInputRef   = useRef(null)
  const dropZoneRef    = useRef(null)

  const [jsonText, setJsonText]     = useState('')
  const [preview, setPreview]       = useState(null)  // { topics: [], error: string }
  const [isDragging, setIsDragging] = useState(false)
  const [importing, setImporting]   = useState(false)
  const [success, setSuccess]       = useState(false)
  const [importError, setImportError] = useState('')

  function parseAndPreview(text) {
    setImportError('')
    setPreview(null)
    if (!text.trim()) return
    try {
      const data   = JSON.parse(text)
      const topics = Array.isArray(data) ? data : [data]
      const err    = validateImport(data)
      if (err) {
        setImportError(err)
        return
      }
      setPreview({ topics })
    } catch {
      setImportError('Invalid JSON — please paste valid course data.')
    }
  }

  function handleTextChange(e) {
    const val = e.target.value
    setJsonText(val)
    parseAndPreview(val)
  }

  function loadFile(file) {
    if (!file) return
    if (!file.name.endsWith('.json') && file.type !== 'application/json') {
      setImportError('Please upload a .json file.')
      return
    }
    const reader = new FileReader()
    reader.onload = e => {
      const text = e.target.result
      setJsonText(text)
      parseAndPreview(text)
    }
    reader.readAsText(file)
  }

  function handleFileInput(e) {
    loadFile(e.target.files?.[0])
  }

  const handleDragOver = useCallback(e => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback(e => {
    if (!dropZoneRef.current?.contains(e.relatedTarget)) {
      setIsDragging(false)
    }
  }, [])

  const handleDrop = useCallback(e => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    loadFile(file)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleImport() {
    if (!preview?.topics?.length || importing) return
    setImporting(true)
    setImportError('')
    try {
      for (const topic of preview.topics) {
        // Strip import meta, create fresh topic
        const { _exportedLessons, id: _oldId, ...topicData } = topic
        topicData.createdAt = new Date().toISOString()
        const newTopicId = await db.topics.add(topicData)

        // Re-import lessons with new topicId
        if (_exportedLessons?.length) {
          for (const lesson of _exportedLessons) {
            const { id: _lessonOldId, ...lessonData } = lesson
            await db.lessons.add({ ...lessonData, topicId: newTopicId })
          }
        }
      }
      setSuccess(true)
      setTimeout(() => navigate('/home'), 1600)
    } catch (err) {
      setImportError('Import failed: ' + err.message)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Drop zone */}
      <div
        ref={dropZoneRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{
          padding: '24px 16px',
          borderRadius: 18,
          border: `2px dashed ${isDragging ? 'var(--color-gold)' : 'var(--color-border)'}`,
          background: isDragging ? 'rgba(201,168,76,0.07)' : 'var(--color-bg-elevated)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          cursor: 'pointer',
          transition: 'border-color 0.2s, background 0.2s',
          userSelect: 'none',
        }}
      >
        <span style={{ fontSize: 32 }}>{isDragging ? '📂' : '📁'}</span>
        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-text)' }}>
          Drop .json file here
        </div>
        <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
          or tap to choose a file
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileInput}
          style={{ display: 'none' }}
        />
      </div>

      {/* Divider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }} />
        <span style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 600 }}>OR PASTE JSON</span>
        <div style={{ flex: 1, height: 1, background: 'var(--color-border)' }} />
      </div>

      {/* Paste textarea */}
      <textarea
        value={jsonText}
        onChange={handleTextChange}
        placeholder='Paste exported course JSON here...'
        style={{
          fontSize: 13,
          fontFamily: 'monospace',
          padding: '14px 16px',
          borderRadius: 14,
          border: `1px solid ${importError ? 'var(--color-red)' : 'var(--color-border)'}`,
          background: 'var(--color-bg-elevated)',
          color: 'var(--color-text)',
          resize: 'none',
          height: 140,
          outline: 'none',
          lineHeight: 1.5,
          transition: 'border-color 0.15s',
        }}
      />

      {/* Error */}
      <AnimatePresence>
        {importError && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(255,75,75,0.1)',
              border: '1px solid var(--color-red)',
              color: 'var(--color-red)',
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            ⚠️ {importError}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview */}
      <AnimatePresence>
        {preview && !importError && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
              Preview
            </div>
            {preview.topics.map((t, i) => (
              <div
                key={i}
                style={{
                  padding: '12px 16px',
                  borderRadius: 14,
                  border: '1px solid var(--color-border-accent)',
                  background: 'var(--color-bg-elevated)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <span style={{ fontSize: 28 }}>{t.emoji || '📚'}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--color-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>
                    {t.level} · {t._exportedLessons?.length ?? t.lessonsGenerated ?? '?'} lessons · {t.language || 'en'}
                  </div>
                </div>
                <div
                  style={{
                    padding: '4px 10px',
                    borderRadius: 20,
                    background: 'rgba(88,204,2,0.15)',
                    color: 'var(--color-green)',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  Ready
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Import button */}
      <motion.button
        whileTap={{ scale: 0.97, y: 2 }}
        onClick={handleImport}
        disabled={!preview || !!importError || importing || success}
        style={{
          padding: '15px',
          borderRadius: 16,
          border: 'none',
          background: success
            ? 'var(--color-green)'
            : (preview && !importError && !importing)
              ? 'linear-gradient(135deg, var(--color-gold), var(--color-gold-hover))'
              : 'var(--color-bg-elevated)',
          boxShadow: (preview && !importError && !importing && !success)
            ? '0 4px 0 var(--color-gold-pressed)'
            : 'none',
          color: (preview && !importError) ? (success ? '#fff' : '#1A1A1A') : 'var(--color-text-muted)',
          fontWeight: 800,
          fontSize: 15,
          cursor: (preview && !importError && !importing && !success) ? 'pointer' : 'default',
          opacity: (!preview || !!importError) ? 0.5 : 1,
          minHeight: 44,
          transition: 'background 0.25s, opacity 0.2s',
        }}
      >
        {success ? '✓ Imported! Redirecting...' : importing ? 'Importing...' : '⬆ Import Course'}
      </motion.button>
    </div>
  )
}

// ─── Empty State ─────────────────────────────────────────────────────────────

function EmptyState({ icon, text }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        padding: '48px 16px',
        color: 'var(--color-text-muted)',
        textAlign: 'center',
      }}
    >
      <span style={{ fontSize: 48 }}>{icon}</span>
      <span style={{ fontSize: 15, lineHeight: 1.5 }}>{text}</span>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CourseShare() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('export')

  const tabs = [
    { id: 'export', label: '⬆ Export' },
    { id: 'import', label: '⬇ Import' },
  ]

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100dvh',
        background: 'var(--color-bg-primary)',
        paddingBottom: 'env(safe-area-inset-bottom, 0)',
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'var(--color-bg-primary)',
          borderBottom: '1px solid var(--color-border)',
          paddingTop: 'env(safe-area-inset-top, 0)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={() => navigate(-1)}
            style={{
              minWidth: 44,
              minHeight: 44,
              borderRadius: '50%',
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg-elevated)',
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <BackIcon size={20} color="var(--color-text-secondary)" />
          </motion.button>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: 'var(--color-text)' }}>
            Share Courses
          </h1>
        </div>

        {/* ── Tabs ── */}
        <div style={{ display: 'flex', padding: '0 16px 12px', gap: 8 }}>
          {tabs.map(tab => (
            <motion.button
              key={tab.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                padding: '10px 16px',
                borderRadius: 12,
                border: activeTab === tab.id
                  ? '1.5px solid var(--color-gold)'
                  : '1px solid var(--color-border)',
                background: activeTab === tab.id
                  ? 'rgba(201,168,76,0.12)'
                  : 'var(--color-bg-elevated)',
                color: activeTab === tab.id ? 'var(--color-gold)' : 'var(--color-text-secondary)',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
                minHeight: 44,
                transition: 'all 0.15s',
              }}
            >
              {tab.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 48px' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: activeTab === 'export' ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: activeTab === 'export' ? 20 : -20 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'export' ? <ExportTab /> : <ImportTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
