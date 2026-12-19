"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, Clock, Mail, Menu, UserRound, X } from "lucide-react";
import { Link, usePathname } from "@/lib/i18n/navigation";
import { site } from "@/lib/site";
import { logo } from "@/lib/site-images";
import { serviceCategoryFacts } from "@/lib/data/services";
import { LanguageSwitcher } from "@/components/language-switcher";
import { InstagramIcon, FacebookIcon } from "@/components/icons/social-icons";
import { useSignedIn } from "@/lib/hooks/use-signed-in";

type NavLink = { href: string; label: string };
type NavItem = NavLink | { id: string; label: string; children: NavLink[] };

function isGroup(item: NavItem): item is { id: string; label: string; children: NavLink[] } {
  return "children" in item;
}

// Dark top bar with hours and e-mail, then a white bar with the logo, the
// menu (two dropdowns, as on the clinic's site) and the booking button.
export function SiteHeader() {
  const t = useTranslations("nav");
  const tServices = useTranslations("services");
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  // The mobile accordion has its own state: the desktop dropdown's
  // click-outside handler must never close it, or the tap on a sub-item
  // closes the list on mousedown before the link receives the click.
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const signedIn = useSignedIn();
  const account = signedIn ? { href: "/portal", label: t("myPages") } : { href: "/login", label: t("clientLogin") };

  const items: NavItem[] = [
    { href: "/", label: t("home") },
    {
      id: "services",
      label: t("weOffer"),
      children: [
        { href: "/services", label: t("allServices") },
        ...serviceCategoryFacts.map((c) => ({ href: `/services/${c.slug}`, label: tServices(`categories.${c.slug}.name`) })),
      ],
    },
    { href: "/offers", label: t("offers") },
    {
      id: "about",
      label: t("aboutMenu"),
      children: [
        { href: "/about", label: t("aboutClinic") },
        { href: "/team", label: t("team") },
        { href: "/visit", label: t("visit") },
        { href: "/shop", label: t("shop") },
        { href: "/faq", label: t("faq") },
        { href: "/referral", label: t("referral") },
      ],
    },
    { href: "/blog", label: t("blog") },
    { href: "/contact", label: t("contact") },
  ];

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const groupActive = (children: NavLink[]) => children.some((c) => isActive(c.href));

  // Close dropdowns on Escape and on a click outside the menu.
  useEffect(() => {
    if (!openMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [openMenu]);

  // A tap on a link closes the mobile menu, also when it points to the page
  // that is already open (the pathname then does not change).
  const closeMobile = () => {
    setMobileOpen(false);
    setMobileGroup(null);
  };

  // A new page closes every menu.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenMenu(null);
    setMobileGroup(null);
    setMobileOpen(false);
  }

  return (
    <header className="relative z-50">
      <div className="hidden bg-night text-[0.8125rem] text-white/85 sm:block">
        <div className="site-container flex h-11 items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand-600" aria-hidden />
              {t("topBarHours")}
            </span>
            <a href={`mailto:${site.email}`} className="flex items-center gap-2 hover:text-white">
              <Mail className="h-4 w-4 text-brand-600" aria-hidden />
              {site.email}
            </a>
          </div>
          <div className="flex items-center gap-2">
            <SocialLink href={site.social.instagram} label="Instagram">
              <InstagramIcon className="h-4 w-4" />
            </SocialLink>
            <SocialLink href={site.social.facebook} label="Facebook">
              <FacebookIcon className="h-4 w-4" />
            </SocialLink>
          </div>
        </div>
      </div>

      <div className="border-b border-black/5 bg-white">
        <div className="site-container flex h-20 items-center justify-between gap-4 xl:h-[6.5rem]">
          <Link href="/" className="shrink-0">
            <Image src={logo.src} alt={site.name} width={128} height={46} priority className="h-[46px] w-[128px]" />
          </Link>

          <nav ref={navRef} aria-label={t("primary")} className="hidden xl:block">
            <ul className="flex items-center gap-0 2xl:gap-3">
              {items.map((item) =>
                isGroup(item) ? (
                  <li
                    key={item.id}
                    className="relative"
                    onMouseEnter={() => setOpenMenu(item.id)}
                    onMouseLeave={() => setOpenMenu((v) => (v === item.id ? null : v))}
                  >
                    <button
                      type="button"
                      aria-expanded={openMenu === item.id}
                      aria-controls={`menu-${item.id}`}
                      onClick={() => setOpenMenu((v) => (v === item.id ? null : item.id))}
                      className={`flex items-center gap-1 whitespace-nowrap px-2.5 py-3 font-heading 2xl:px-3 text-[0.95rem] font-medium transition-colors hover:text-ink ${
                        groupActive(item.children) ? "text-ink" : "text-ink-muted"
                      }`}
                    >
                      {item.label}
                      <ChevronDown className={`h-4 w-4 transition-transform ${openMenu === item.id ? "rotate-180" : ""}`} aria-hidden />
                    </button>
                    <ul
                      id={`menu-${item.id}`}
                      hidden={openMenu !== item.id}
                      className="absolute left-0 top-full min-w-64 rounded-2xl bg-white p-3 shadow-[0_18px_50px_-12px_rgba(45,46,51,0.3)]"
                    >
                      {item.children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            aria-current={isActive(child.href) && pathname === child.href ? "page" : undefined}
                            className={`block rounded-xl px-4 py-2.5 text-[0.9375rem] transition-colors hover:bg-beige hover:text-ink ${
                              pathname === child.href ? "font-semibold text-ink" : "text-ink-muted"
                            }`}
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                ) : (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={pathname === item.href ? "page" : undefined}
                      className={`block whitespace-nowrap px-2.5 py-3 font-heading 2xl:px-3 text-[0.95rem] font-medium transition-colors hover:text-ink ${
                        isActive(item.href) ? "text-ink" : "text-ink-muted"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </nav>

          <div className="hidden items-center gap-3 xl:flex 2xl:gap-4">
            <LanguageSwitcher />
            <Link href={account.href} className="flex items-center gap-1.5 whitespace-nowrap font-heading text-[0.95rem] font-medium text-ink-muted hover:text-ink">
              <UserRound className="h-4 w-4" aria-hidden />
              {account.label}
            </Link>
            <Link href="/book" className="btn btn-primary btn-sm whitespace-nowrap">
              {t("onlineBooking")}
            </Link>
          </div>

          <div className="flex items-center gap-2 xl:hidden">
            <LanguageSwitcher />
            <button
              type="button"
              aria-label={t("toggleMenu")}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-beige"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      <div id="mobile-menu" hidden={!mobileOpen} className="absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain sm:max-h-[calc(100dvh-7.75rem)] border-b border-black/5 bg-white shadow-lg xl:hidden">
        <nav aria-label={t("primary")} className="site-container py-4">
          <ul className="flex flex-col">
            {items.map((item) =>
              isGroup(item) ? (
                <li key={item.id} className="border-b border-black/5">
                  <button
                    type="button"
                    aria-expanded={mobileGroup === item.id}
                    aria-controls={`mobile-menu-${item.id}`}
                    onClick={() => setMobileGroup((v) => (v === item.id ? null : item.id))}
                    className="flex w-full items-center justify-between py-3.5 font-heading text-base font-semibold text-ink"
                  >
                    {item.label}
                    <ChevronDown className={`h-5 w-5 transition-transform ${mobileGroup === item.id ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                  <ul id={`mobile-menu-${item.id}`} hidden={mobileGroup !== item.id} className="pb-3 pl-3">
                    {item.children.map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          onClick={closeMobile}
                          aria-current={pathname === child.href ? "page" : undefined}
                          className="block py-2 text-[0.9375rem] text-ink-muted hover:text-ink"
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ) : (
                <li key={item.href} className="border-b border-black/5">
                  <Link
                    href={item.href}
                    onClick={closeMobile}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className="block py-3.5 font-heading text-base font-semibold text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              )
            )}
          </ul>
          <div className="mt-5 flex flex-col gap-3">
            <Link href="/book" onClick={closeMobile} className="btn btn-primary">
              {t("onlineBooking")}
            </Link>
            <Link href={account.href} onClick={closeMobile} className="btn btn-outline">
              {account.label}
            </Link>
            <a href={site.phoneHref} className="btn btn-dark">
              {t("callUs", { phone: site.phone })}
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}

function SocialLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white/85 transition-colors hover:border-brand-600 hover:text-white"
    >
      {children}
    </a>
  );
}
