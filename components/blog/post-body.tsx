import { parseBody, type Inline } from "@/lib/blog";
import { Link } from "@/lib/i18n/navigation";

function Inlines({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, i) => {
        if (part.type === "bold") return <strong key={i}>{part.text}</strong>;
        if (part.type === "link") {
          return part.href.startsWith("/") ? (
            <Link key={i} href={part.href}>
              {part.text}
            </Link>
          ) : (
            <a key={i} href={part.href} rel="noopener noreferrer" target={part.href.startsWith("https:") ? "_blank" : undefined}>
              {part.text}
            </a>
          );
        }
        return <span key={i}>{part.text}</span>;
      })}
    </>
  );
}

// Renders a post body (lib/blog.ts format) as React elements. Text is never
// injected as HTML.
export function PostBody({ body, className = "prose-clinic" }: { body: string; className?: string }) {
  return (
    <div className={className}>
      {parseBody(body).map((block, i) => {
        switch (block.type) {
          case "h2":
            return <h2 key={i}><Inlines parts={block.content} /></h2>;
          case "h3":
            return <h3 key={i}><Inlines parts={block.content} /></h3>;
          case "ul":
            return (
              <ul key={i}>
                {block.items.map((item, j) => (
                  <li key={j}><Inlines parts={item} /></li>
                ))}
              </ul>
            );
          default:
            return <p key={i}><Inlines parts={block.content} /></p>;
        }
      })}
    </div>
  );
}
