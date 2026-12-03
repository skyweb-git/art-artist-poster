import React, { useState, useRef, useEffect } from 'react';
import { Download, X, Upload, Trash2, ArrowUp, RefreshCw } from 'lucide-react';
import posterBg from './artdistrict-carnival-s1.jpg';

export default function App() {
  // --- STATE DEFINITIONS ---
  const [artImage, setArtImage] = useState(null);
  const [artistImage, setArtistImage] = useState(null);
  const [username, setUsername] = useState('');

  const [isExporting, setIsExporting] = useState(false);
  const fileInputRef = useRef(null);

  // --- CROP MODAL STATE ---
  const [cropTarget, setCropTarget] = useState(null); // null or { sectionId: 'art' | 'artist', imageSrc }
  const [zoom, setZoom] = useState(1.0);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [viewportSize, setViewportSize] = useState({ width: 320, height: 320 });

  const viewportRef = useRef(null);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const translateStartRef = useRef({ x: 0, y: 0 });

  // --- MEASURE VIEWPORT ON OPEN ---
  useEffect(() => {
    if (cropTarget && viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect();
      if (rect.width > 0) {
        setViewportSize({
          width: rect.width,
          height: rect.height
        });
      }
    }
  }, [cropTarget]);

  // --- IMAGE UPLOAD HANDLERS ---
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file && fileInputRef.current?.dataset?.sectionId) {
      const sectionId = fileInputRef.current.dataset.sectionId;
      const reader = new FileReader();
      reader.onload = (event) => {
        setCropTarget({
          sectionId,
          imageSrc: event.target.result
        });
        setZoom(1.0);
        setTranslate({ x: 0, y: 0 });
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileUpload = (sectionId, e) => {
    if (e) e.stopPropagation();
    if (fileInputRef.current) {
      fileInputRef.current.dataset.sectionId = sectionId;
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const removePhoto = (sectionId, e) => {
    if (e) e.stopPropagation();
    if (sectionId === 'art') setArtImage(null);
    if (sectionId === 'artist') setArtistImage(null);
  };

  // --- MATH FOR CROPPING COORDINATES ---
  const getCropperLayout = () => {
    if (imgSize.width === 0 || imgSize.height === 0) {
      return { width: 0, height: 0, left: 0, top: 0 };
    }

    const scaleX = viewportSize.width / imgSize.width;
    const scaleY = viewportSize.height / imgSize.height;
    const baseScale = Math.max(scaleX, scaleY);
    const finalScale = baseScale * zoom;

    const w = imgSize.width * finalScale;
    const h = imgSize.height * finalScale;

    const defaultLeft = (viewportSize.width - w) / 2;
    const defaultTop = (viewportSize.height - h) / 2;

    const left = Math.min(0, Math.max(viewportSize.width - w, defaultLeft + translate.x));
    const top = Math.min(0, Math.max(viewportSize.height - h, defaultTop + translate.y));

    return {
      width: w,
      height: h,
      left,
      top,
      scale: finalScale
    };
  };

  const layout = getCropperLayout();

  // --- CROP DRAG HANDLERS ---
  const handleCropMouseDown = (e) => {
    e.preventDefault();
    isDraggingRef.current = true;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    translateStartRef.current = { ...translate };
  };

  const handleCropMouseMove = (e) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setTranslate({
      x: translateStartRef.current.x + dx,
      y: translateStartRef.current.y + dy
    });
  };

  const handleCropMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleCropTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    isDraggingRef.current = true;
    dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    translateStartRef.current = { ...translate };
  };

  const handleCropTouchMove = (e) => {
    if (!isDraggingRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStartRef.current.x;
    const dy = e.touches[0].clientY - dragStartRef.current.y;
    setTranslate({
      x: translateStartRef.current.x + dx,
      y: translateStartRef.current.y + dy
    });
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      isDraggingRef.current = false;
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, []);

  // --- CROP AND SAVE HANDLER ---
  const handleSaveCrop = () => {
    if (!cropTarget || imgSize.width === 0 || imgSize.height === 0) return;

    const targetSize = 800; // Square target 800x800

    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      alert('Could not initialize canvas context');
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const drawScale = targetSize / viewportSize.width;
      
      const highResW = layout.width * drawScale;
      const highResH = layout.height * drawScale;
      const highResX = layout.left * drawScale;
      const highResY = layout.top * drawScale;

      ctx.drawImage(img, highResX, highResY, highResW, highResH);

      if (cropTarget.sectionId === 'art') {
        setArtImage(canvas.toDataURL('image/png', 1.0));
      } else if (cropTarget.sectionId === 'artist') {
        setArtistImage(canvas.toDataURL('image/png', 1.0));
      }

      setCropTarget(null);
    };
    img.src = cropTarget.imageSrc;
  };

  // --- EXPORT TO IMAGE (CANVAS DRAWING) ---
  const handleExport = () => {
    setIsExporting(true);

    const width = 1080;
    const height = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      alert('Could not initialize canvas context');
      setIsExporting(false);
      return;
    }

    const drawProcess = async () => {
      // 1. Draw Base Poster Image Template (ArtDistrict Carnival S1)
      await new Promise((resolve) => {
        const baseImg = new Image();
        baseImg.crossOrigin = 'anonymous';
        baseImg.onload = () => {
          ctx.drawImage(baseImg, 0, 0, width, height);
          resolve();
        };
        baseImg.onerror = () => {
          console.error('Failed to load poster background image');
          resolve();
        };
        baseImg.src = posterBg;
      });

      // Helper function to draw box or cropped image
      const drawBoxContent = (imageSrc, label, x, y, w, h, pad = 2) => {
        return new Promise((resolve) => {
          ctx.save();
          if (imageSrc) {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              const drawX = x - pad;
              const drawY = y - pad;
              const drawW = w + (pad * 2);
              const drawH = h + (pad * 2);

              ctx.beginPath();
              ctx.rect(drawX, drawY, drawW, drawH);
              ctx.clip();
              ctx.drawImage(img, drawX, drawY, drawW, drawH);

              ctx.restore();
              resolve();
            };
            img.onerror = () => {
              ctx.restore();
              resolve();
            };
            img.src = imageSrc;
          } else {
            // Draw default light-grey box placeholder (matches grey boxes on S1 poster)
            ctx.fillStyle = '#C8D1DA';
            ctx.fillRect(x, y, w, h);

            // Dashed inner border
            ctx.strokeStyle = 'rgba(31, 41, 55, 0.45)';
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 6]);
            ctx.strokeRect(x + 16, y + 16, w - 32, h - 32);

            // White Circle with Upward Arrow
            const centerX = x + w / 2;
            const centerY = y + h / 2 - 16;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.beginPath();
            ctx.arc(centerX, centerY, 24, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(centerX, centerY, 18, 0, Math.PI * 2);
            ctx.fill();

            // Arrow symbol
            ctx.fillStyle = '#C51D24';
            ctx.font = '900 20px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('↑', centerX, centerY - 1);

            // Label text below
            ctx.fillStyle = '#1F2937';
            ctx.font = '700 22px "Outfit", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(label, centerX, centerY + 30);

            ctx.restore();
            resolve();
          }
        });
      };

      // 2. Draw Art Image (Left Grey Box: x=129, y=676, w=358, h=355)
      await drawBoxContent(artImage, 'Upload Artwork', 129, 676, 358, 355, 2);

      // 3. Draw Artist Image (Right Grey Box: x=551, y=635, w=376, h=354)
      await drawBoxContent(artistImage, 'Upload Your Photo', 551, 635, 376, 354, 2);

      // 4. Draw Instagram Username vertically starting below the IG icon (icon x72-107, y675-710)
      // Start x=89 (under icon), y=725 (just below icon); runs top-to-bottom in the red strip left of the Art box.
      const cleanUsername = username.trim()
        ? username.trim().replace(/^@+/, '')
        : 'yourusername';

      ctx.save();
      ctx.translate(89, 725);
      ctx.rotate(Math.PI / 2);
      ctx.font = '700 26px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(cleanUsername, 0, 0);
      ctx.restore();

      // 5. Trigger download
      try {
        const dataUrl = canvas.toDataURL('image/png', 1.0);
        const link = document.createElement('a');
        link.download = `ArtDistrict_Carnival_S1_Poster_${Date.now()}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err) {
        console.error('Failed to export poster image:', err);
        alert('Could not export poster. Please try again.');
      }

      setIsExporting(false);
    };

    if (document.fonts) {
      document.fonts.ready.then(() => {
        drawProcess();
      }).catch(() => {
        drawProcess();
      });
    } else {
      setTimeout(drawProcess, 400);
    }
  };

  return (
    <div className="workspace-center">
      {/* Hidden file input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        style={{ display: 'none' }} 
        accept="image/*"
      />

      <header className="app-header">
        <h1 className="app-title">ArtDistrict Carnival S1 Poster Studio</h1>
        <p className="app-subtitle">Click directly on the poster to upload Art & Artist photos & type your handle</p>
      </header>

      {/* --- POSTER PREVIEW --- */}
      <div className="poster-wrapper">
        <div className="poster-border-highlight" />

        <div className="poster-frame">
          <img src={posterBg} alt="ArtDistrict Carnival S1 Poster Template" className="poster-template-bg" />

          {/* ART PICTURE BOX (Left grey box: x=129, y=676, w=358, h=355) */}
          <div 
            className={`poster-overlay-box sec-art-box ${!artImage ? 'empty' : 'has-image'}`}
            onClick={(e) => triggerFileUpload('art', e)}
            title="Click to upload Artwork picture"
          >
            {artImage ? (
              <>
                <img src={artImage} alt="Art" className="box-image" />
                <div className="image-hover-actions">
                  <button className="action-pill-btn" onClick={(e) => triggerFileUpload('art', e)} title="Change photo">
                    <RefreshCw size={14} />
                    <span>Change</span>
                  </button>
                  <button className="action-pill-btn remove" onClick={(e) => removePhoto('art', e)} title="Remove photo">
                    <Trash2 size={14} />
                  </button>
                </div>
              </>
            ) : (
              <div className="placeholder-content">
                <div className="upload-icon-circle">
                  <ArrowUp size={16} />
                </div>
                <span className="placeholder-title">Upload Artwork</span>
              </div>
            )}
          </div>

          {/* ARTIST PICTURE BOX (Right grey box: x=551, y=635, w=376, h=354) */}
          <div 
            className={`poster-overlay-box sec-artist-box ${!artistImage ? 'empty' : 'has-image'}`}
            onClick={(e) => triggerFileUpload('artist', e)}
            title="Click to upload Artist photo"
          >
            {artistImage ? (
              <>
                <img src={artistImage} alt="Artist" className="box-image" />
                <div className="image-hover-actions">
                  <button className="action-pill-btn" onClick={(e) => triggerFileUpload('artist', e)} title="Change photo">
                    <RefreshCw size={14} />
                    <span>Change</span>
                  </button>
                  <button className="action-pill-btn remove" onClick={(e) => removePhoto('artist', e)} title="Remove photo">
                    <Trash2 size={14} />
                  </button>
                </div>
              </>
            ) : (
              <div className="placeholder-content">
                <div className="upload-icon-circle">
                  <ArrowUp size={16} />
                </div>
                <span className="placeholder-title">Upload Your Photo</span>
              </div>
            )}
          </div>

          {/* INLINE EDITABLE USERNAME DIRECTLY ON POSTER */}
          <input
            type="text"
            className="username-input-on-poster"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onFocus={(e) => e.target.select()}
            placeholder="yourusername"
            title="Click to edit handle directly on poster"
          />
        </div>
      </div>

      {/* --- DOWNLOAD BUTTON --- */}
      <div className="actions-container">
        <button 
          onClick={handleExport}
          disabled={isExporting}
          className="download-btn-premium"
        >
          <ArrowUp size={18} style={{ transform: 'rotate(180deg)' }} />
          <span>{isExporting ? 'Generating Poster...' : 'Download Poster'}</span>
        </button>
      </div>

      <footer className="footer-credits-centered">
        ArtArtist.in Poster Studio &copy; 2026. All rights reserved.
      </footer>

      {/* --- PREMIUM CROP MODAL --- */}
      {cropTarget && (
        <div className="crop-modal-overlay">
          <div className="crop-modal">
            <div className="crop-modal-header">
              <h2>Crop {cropTarget.sectionId === 'art' ? 'Artwork' : 'Your Photo'}</h2>
              <button className="crop-modal-close" onClick={() => setCropTarget(null)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="crop-modal-body">
              <img 
                src={cropTarget.imageSrc} 
                alt="Image loading helper" 
                style={{ display: 'none' }}
                onLoad={(e) => {
                  setImgSize({
                    width: e.target.naturalWidth,
                    height: e.target.naturalHeight
                  });
                }}
              />

              <div 
                className="crop-viewport square-viewport"
                ref={viewportRef}
                onMouseDown={handleCropMouseDown}
                onMouseUp={handleCropMouseUp}
                onTouchStart={handleCropTouchStart}
                onTouchMove={handleCropTouchMove}
                onTouchEnd={handleCropMouseUp}
              >
                {imgSize.width > 0 && (
                  <img 
                    src={cropTarget.imageSrc} 
                    alt="Target crop preview"
                    className="crop-image"
                    style={{
                      width: `${layout.width}px`,
                      height: `${layout.height}px`,
                      left: `${layout.left}px`,
                      top: `${layout.top}px`
                    }}
                  />
                )}
                <div className="crop-viewport-overlay">
                  <div className="crop-grid-line h-1"></div>
                  <div className="crop-grid-line h-2"></div>
                  <div className="crop-grid-line v-1"></div>
                  <div className="crop-grid-line v-2"></div>
                </div>
              </div>

              <div className="crop-tip-text">
                Drag the image to adjust position. Use zoom slider below.
              </div>

              <div className="crop-slider-container">
                <span className="crop-slider-label">Zoom Scale</span>
                <input 
                  type="range"
                  min="1.0"
                  max="3.0"
                  step="0.02"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="slider-input"
                />
              </div>
            </div>

            <div className="crop-modal-footer">
              <button className="btn btn-secondary" onClick={() => setCropTarget(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSaveCrop}>
                Crop & Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
