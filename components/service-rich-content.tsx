import type { ServiceRichContent } from "@/lib/data/services";

// A service page's long text, styled like the clinic's pages: h2 headings,
// grey body text and plain bullet lists with bold labels.
export function ServiceRichContentBlock({ content, showIntro = true }: { content: ServiceRichContent; showIntro?: boolean }) {
  return (
    <div className="prose-clinic">
      {showIntro && <p>{content.intro}</p>}
      {content.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.body && <p className="mt-4">{section.body}</p>}
          {section.bullets && (
            <ul className="mt-4">
              {section.bullets.map((bullet) => (
                <li key={bullet.label}>
                  {bullet.detail ? (
                    <>
                      <strong>{bullet.label}:</strong> {bullet.detail}
                    </>
                  ) : (
                    bullet.label
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
