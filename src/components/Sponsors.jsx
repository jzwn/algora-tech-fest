import React, { useEffect, useState, useMemo, useRef } from 'react';

// Remote repository configuration
const REPO_OWNER = 'jzwn';
const REPO_NAME = 'algora-tech-fest';
const DATA_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/main/sponsors.json`;

function isVideoUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    return new URL(url, window.location.href).pathname.toLowerCase().endsWith('.mp4');
  } catch {
    return /\.mp4($|\?|#)/i.test(url);
  }
}

export default function Sponsors() {
  const [sponsors, setSponsors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeVideoSponsor, setActiveVideoSponsor] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    fetch(`${DATA_URL}?t=${Date.now()}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch sponsors`);
        return res.json();
      })
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setSponsors(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('[Sponsors] Live fetch error:', err.message);
        // Try local fallback
        fetch('/sponsors.json')
          .then((r) => r.json())
          .then((data) => {
            if (isMounted && Array.isArray(data)) {
              setSponsors(data);
            }
            if (isMounted) setLoading(false);
          })
          .catch(() => {
            if (isMounted) setLoading(false);
          });
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const closeVideoModal = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setActiveVideoSponsor(null);
  };

  useEffect(() => {
    if (!activeVideoSponsor) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeVideoModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeVideoSponsor]);

  const groupedRows = useMemo(() => {
    const groups = {};
    sponsors.forEach((sponsor) => {
      const priorityNum = parseFloat(sponsor.priority) || 1;
      const row = Math.floor(priorityNum);
      if (!groups[row]) groups[row] = [];
      groups[row].push({ ...sponsor, numericPriority: priorityNum });
    });

    Object.keys(groups).forEach((row) => {
      groups[row].sort((a, b) => a.numericPriority - b.numericPriority);
    });

    return Object.keys(groups)
      .sort((a, b) => Number(a) - Number(b))
      .map((row) => ({
        rowNumber: Number(row),
        items: groups[row],
      }));
  }, [sponsors]);

  if (loading) {
    return (
      <section className="sponsors" id="sponsors" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <p style={{ fontFamily: 'var(--mono)', fontSize: '0.8rem', color: 'var(--gray)' }}>
          ⚡ Loading partners & sponsors...
        </p>
      </section>
    );
  }

  if (sponsors.length === 0) return null;

  return (
    <section className="sponsors" id="sponsors">
      <div className="section-header">
        <span className="section-label">Our Partners</span>
        <span className="section-num">05</span>
      </div>

      <h2 className="sponsors-heading">SPONSORS</h2>
      <p style={{ fontFamily: 'var(--mono)', fontSize: '0.75rem', color: 'var(--gray)', textAlign: 'center', marginBottom: '40px', letterSpacing: '1px', textTransform: 'uppercase' }}>
        Empowering Tech Fest 2027
      </p>

      {/* Row-by-Row Dynamic Sponsors Grid */}
      <div className="sponsor-rows-container">
        {groupedRows.map(({ rowNumber, items }) => {
          const rowClass = rowNumber === 1 ? 'sponsor-row-1' : rowNumber === 2 ? 'sponsor-row-2' : 'sponsor-row-default';
          const cardClass = rowNumber === 1 ? 'sponsor-card-row-1' : rowNumber === 2 ? 'sponsor-card-row-2' : 'sponsor-card-row-default';

          return (
            <div
              key={`row-${rowNumber}`}
              className={`sponsor-row-group ${rowClass}`}
            >
              {items.map((sponsor) => {
                const hasVideo = isVideoUrl(sponsor.website);

                const cardContent = (
                  <>
                    {hasVideo && (
                      <span className="sponsor-video-badge" title="Watch promo video">
                        <span>▶</span> Promo
                      </span>
                    )}
                    <img
                      src={sponsor.logo}
                      alt={`${sponsor.name} logo`}
                      className="sponsor-dynamic-logo"
                      loading="lazy"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        if (e.target.nextSibling) {
                          e.target.nextSibling.style.display = 'block';
                        }
                      }}
                    />
                    <span className="sponsor-dynamic-name-fallback">{sponsor.name}</span>
                    <span className="sponsor-dynamic-tier">{sponsor.tier || sponsor.name}</span>
                  </>
                );

                return hasVideo ? (
                  <div
                    key={sponsor.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveVideoSponsor(sponsor)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveVideoSponsor(sponsor);
                      }
                    }}
                    className={`sponsor-dynamic-card group ${cardClass} sponsor-video-card`}
                    aria-label={`Watch ${sponsor.name} promo video`}
                    title={`Watch ${sponsor.name} promo video`}
                  >
                    {cardContent}
                  </div>
                ) : (
                  <a
                    key={sponsor.id}
                    href={sponsor.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`sponsor-dynamic-card group ${cardClass}`}
                    title={`Visit ${sponsor.name}`}
                  >
                    {cardContent}
                  </a>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Video Modal Popup */}
      {activeVideoSponsor && (
        <div className="sponsor-video-modal-overlay" onClick={closeVideoModal} role="presentation">
          <div
            className="sponsor-video-modal-content"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sponsor-video-title"
          >
            <div className="sponsor-video-modal-header">
              <div className="sponsor-video-modal-brand">
                {activeVideoSponsor.logo && (
                  <img
                    src={activeVideoSponsor.logo}
                    alt=""
                    className="sponsor-video-modal-logo"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                )}
                <div>
                  <h4 id="sponsor-video-title" className="sponsor-video-modal-title">
                    {activeVideoSponsor.name}
                  </h4>
                  <p className="sponsor-video-modal-tier">
                    {activeVideoSponsor.tier || 'Featured Sponsor'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="sponsor-video-modal-close"
                onClick={closeVideoModal}
                aria-label="Close video pop-up"
              >
                ✕
              </button>
            </div>

            <div className="sponsor-video-wrapper">
              <video
                ref={videoRef}
                controls
                controlsList="nodownload"
                autoPlay
                playsInline
                preload="auto"
                className="sponsor-modal-video"
                key={activeVideoSponsor.website}
                onError={async () => {
                  if (activeVideoSponsor?.website) {
                    try {
                      const res = await fetch(activeVideoSponsor.website);
                      if (!res.ok) return;
                      const blob = await res.blob();
                      const videoBlob = new Blob([blob], { type: 'video/mp4' });
                      const blobUrl = URL.createObjectURL(videoBlob);
                      if (videoRef.current) {
                        videoRef.current.src = blobUrl;
                        videoRef.current.play().catch(() => {});
                      }
                    } catch (err) {
                      console.warn('Video stream fallback error:', err);
                    }
                  }
                }}
              >
                <source src={activeVideoSponsor.website} type="video/mp4" />
                Your browser does not support HTML5 video.
              </video>
            </div>

            <div className="sponsor-video-modal-footer">
              <span className="sponsor-video-modal-hint">Official Promo Video</span>
              {activeVideoSponsor.link_2 && (
                <a
                  href={activeVideoSponsor.link_2}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sponsor-modal-website-btn"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span>View Site</span>
                  <span className="btn-arrow">↗</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Gratitude Card for Alumni, Teachers & Staff */}
      <div className="sponsor-gratitude-card">
        <div className="sponsor-gratitude-topline" />
        <div className="sponsor-gratitude-eyebrow">✦ With Heartfelt Gratitude ✦</div>
        <h3 className="sponsor-gratitude-title">Thank You to Our Pillars of Support</h3>
        <p className="sponsor-gratitude-text">
          We extend our sincere gratitude to our beloved alumni, dedicated teachers, and supportive staff
          for their generous contributions, guidance, and encouragement. Your unwavering support has been
          instrumental in bringing ALGORA 2027 to life.
        </p>
        <div className="sponsor-gratitude-chips">
          <span>Alumni</span>
          <span>Teachers</span>
          <span>Staff</span>
        </div>
      </div>

      {/* Become a Sponsor CTA */}
      <div className="sponsor-cta">
        <div className="sponsor-cta-text">
          <h3>Become a Sponsor</h3>
          <p>Reach hundreds of tech-minded students, innovators, and educators.</p>
        </div>
        <a
          className="btn-primary"
          href="#contact"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          Get in Touch →
        </a>
      </div>
    </section>
  );
}
