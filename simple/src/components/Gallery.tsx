import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "../lib/animations";
import { gallery } from "../data";

export default function Gallery() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-gallery-card]").forEach((card, index) => {
        const image = card.querySelector("img");
        gsap.fromTo(
          card,
          { y: 70, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1.1,
            ease: "power3.out",
            scrollTrigger: { trigger: card, start: "top 92%", once: true },
          },
        );
        if (image) {
          gsap.fromTo(
            image,
            { yPercent: -6, scale: 1.12, rotate: index % 2 === 0 ? -1.2 : 1.2 },
            {
              yPercent: 6,
              rotate: 0,
              ease: "none",
              scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: 0.6 },
            },
          );
        }
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section id="galerie" className="section">
      
      <div className="shell">
        
        <div className="flex flex-col gap-5 border-b border-line/12 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="mono-label">Galerie</span>
            <h2 className="display-lg mt-3">
              Communauté <span className="text-accent">active</span>
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-muted">
            Je participe aussi à des projets communautaires, des hackathons et des événements autour de la tech.
          </p>
        </div>

        <div ref={rootRef} className="relative mt-8 space-y-8 pb-6">
          {gallery.map((photo, index) => (
              // Si la condition est fausse, vous pouvez ajouter une autre condition ici
              <div
                key={photo.src}
                data-gallery-card
                className={`sticky opacity-0 ${
                  index % 2 === 0 ? "mr-auto" : "ml-auto"
                } w-full sm:w-[86%]`}
                style={{ top: `calc(12vh + ${index * 16}px)` }}
              >
                <figure className="overflow-hidden border border-line/12 bg-surface">
                  <div className={`relative overflow-hidden ${index % 2 === 0 ? "h-[320px] sm:h-[420px]" : "h-[280px] sm:h-[380px] lg:h-[440px]"}`}>
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    {/* <span className="absolute left-4 top-4 font-mono text-[9px] uppercase tracking-[0.18em] text-white/80">
                      0{index + 1} / 0{gallery.length}
                    </span> */}
                  </div>
                  <figcaption className="flex items-center justify-between gap-4 px-4 py-3">
                    <div>
                      <p className="font-display text-[18px] uppercase leading-none">{photo.caption}</p>
                      <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                        {photo.place}
                      </p>
                    </div>
                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                      {photo.year}
                    </span>
                  </figcaption>
                </figure>
              </div>
          ))}
        </div>
      </div>
      
    </section>
  );
}
