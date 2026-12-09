import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, ImagePlus, Share2, Trash2 } from 'lucide-react';
import { buildStoryModel, canWebShareFiles, exportStoryImage, renderStoryCanvas } from '../data/storyExport';
import { isAndroid } from '../data/workoutStore';

export function StoryExportModal({ data, onClose }) {
  const dialogRef = useRef(null);
  const fileInputRef = useRef(null);
  const [showXp, setShowXp] = useState(true);
  const [showLoads, setShowLoads] = useState(true);
  const [cardOpacity, setCardOpacity] = useState(86);
  const [contentScale, setContentScale] = useState(100);
  const [photoName, setPhotoName] = useState('');
  const [backgroundImage, setBackgroundImage] = useState(null);
  const [rendered, setRendered] = useState(null);
  const [rendering, setRendering] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const webShareAvailable = useMemo(() => !isAndroid && canWebShareFiles(), []);

  useEffect(() => {
    const node = dialogRef.current;
    node.showModal();
    return () => node.close();
  }, []);

  const model = useMemo(
    () => buildStoryModel(data, { showXp, showLoads }),
    [data, showXp, showLoads],
  );

  useEffect(() => {
    let active = true;
    setRendering(true);
    setError('');
    renderStoryCanvas(model, {
      backgroundImage,
      cardOpacity: cardOpacity / 100,
      contentScale: contentScale / 100,
    })
      .then(result => {
        if (!active) return;
        setRendered(result);
        setRendering(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Não foi possível gerar a imagem do Story.');
        setRendering(false);
      });
    return () => { active = false; };
  }, [model, backgroundImage, cardOpacity, contentScale]);

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setStatus('');
    setError('');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      setBackgroundImage(img);
      setPhotoName(file.name);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Não foi possível ler a foto selecionada. Tente outro arquivo de imagem.');
    };
    img.src = url;
  }

  function clearPhoto() {
    setBackgroundImage(null);
    setPhotoName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleExport(mode) {
    if (!rendered || busy) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const result = await exportStoryImage({
        blob: rendered.blob,
        base64: rendered.base64,
        filename: rendered.filename,
        mode,
      });
      if (mode === 'save') {
        setStatus('Story salvo na galeria (Pictures/BodyUp).');
      } else if (result?.target === 'instagram') {
        setStatus('Abrindo no editor de Stories do Instagram…');
      } else if (result?.target === 'download') {
        setStatus('Imagem PNG (1080×1920) baixada.');
      } else {
        setStatus('Story pronto para compartilhar.');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Não foi possível exportar o Story. Tente novamente.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <dialog
    ref={dialogRef}
    className="post-dialog post-story-dialog"
    aria-labelledby="post-story-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
  >
    <header className="post-heading">
      <div>
        <h2 id="post-story-title">Exportar Story</h2>
        <p>Formato Instagram · 1080 × 1920 (9:16)</p>
      </div>
      <button type="button" className="button button-secondary" onClick={onClose}>Fechar</button>
    </header>

    <div className="post-story-layout">
      <div className="post-story-preview-wrap">
        {rendered?.dataUrl ? (
          <img
            className="post-story-preview"
            src={rendered.dataUrl}
            alt="Prévia do Story do treino em formato 9 por 16"
            width={1080}
            height={1920}
          />
        ) : (
          <div className="post-story-loading" role="status">
            {rendering ? 'Gerando Story…' : 'Prévia indisponível'}
          </div>
        )}
      </div>

      <div className="post-story-controls">
        <div className="post-story-group">
          <strong>Fundo do Story</strong>
          <div className="training-inline">
            <label className="button button-secondary post-story-file">
              <ImagePlus size={18} aria-hidden="true" />
              <span>{backgroundImage ? 'Trocar foto' : 'Usar foto de fundo'}</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
              />
            </label>
            {backgroundImage && (
              <button type="button" className="button button-secondary" onClick={clearPhoto}>
                <Trash2 size={16} aria-hidden="true" /> Remover foto
              </button>
            )}
          </div>
          {photoName && <small className="post-story-photo-name">Foto ativa: {photoName}</small>}
        </div>

        <div className="post-story-group">
          <strong>Aparência e tamanho</strong>
          <label className="post-story-check">
            <input
              type="checkbox"
              checked={cardOpacity === 0}
              onChange={event => setCardOpacity(event.target.checked ? 0 : (backgroundImage ? 86 : 100))}
            />
            <span>Fundo dos cartões transparente</span>
          </label>
          <label className="post-story-slider">
            <span>Opacidade dos cartões · {cardOpacity}%</span>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={cardOpacity}
              onChange={event => setCardOpacity(Number(event.target.value))}
            />
          </label>
          <label className="post-story-slider">
            <span>Tamanho do conteúdo · {contentScale}%</span>
            <input
              type="range"
              min="65"
              max="100"
              step="5"
              value={contentScale}
              onChange={event => setContentScale(Number(event.target.value))}
            />
          </label>
        </div>

        <div className="post-story-group">
          <strong>Opções do card</strong>
          <label className="post-story-check">
            <input type="checkbox" checked={showXp} onChange={event => setShowXp(event.target.checked)} />
            <span>Mostrar XP e nível</span>
          </label>
          <label className="post-story-check">
            <input type="checkbox" checked={showLoads} onChange={event => setShowLoads(event.target.checked)} />
            <span>Mostrar cargas (kg)</span>
          </label>
        </div>

        <div className="post-story-actions">
          {isAndroid ? <>
            <button
              type="button"
              className="button button-primary"
              disabled={busy || rendering || !rendered}
              onClick={() => handleExport('share')}
            >
              <Share2 size={18} aria-hidden="true" /> Compartilhar nos Stories
            </button>
            <button
              type="button"
              className="button button-secondary"
              disabled={busy || rendering || !rendered}
              onClick={() => handleExport('save')}
            >
              <Download size={18} aria-hidden="true" /> Salvar na galeria
            </button>
          </> : <>
            <button
              type="button"
              className="button button-primary"
              disabled={busy || rendering || !rendered}
              onClick={() => handleExport('download')}
            >
              <Download size={18} aria-hidden="true" /> Baixar PNG (Story)
            </button>
            {webShareAvailable && (
              <button
                type="button"
                className="button button-secondary"
                disabled={busy || rendering || !rendered}
                onClick={() => handleExport('share')}
              >
                <Share2 size={18} aria-hidden="true" /> Compartilhar
              </button>
            )}
          </>}
        </div>

        {status && <p className="post-story-status" role="status">{status}</p>}
        {error && <p className="post-story-error" role="alert">{error}</p>}
      </div>
    </div>
  </dialog>;
}
