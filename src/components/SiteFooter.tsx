import Link from 'next/link';
import type { SiteSettings } from '@/lib/content';
import { formatPhoneForDisplay, normalizePhone } from '@/lib/phone';
import { PROJECTS, projectTitle } from '@/lib/projects';
import { OrnamentBand } from './details';
import { Divider, EmblemMark } from './ornament';

/**
 * Подвал — один на все страницы, живёт в layout. Содержимое из настроек,
 * чтобы правилось в админке. Заказчица просила, чтобы автор и телефон
 * были внизу каждой страницы.
 */
export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const phone = normalizePhone(settings.contactPhone);
  const socials = [
    { url: settings.instagramUrl, label: 'Instagram', icon: <InstagramIcon /> },
    { url: settings.tiktokUrl, label: 'TikTok', icon: <TiktokIcon /> },
    { url: settings.youtubeUrl, label: 'YouTube', icon: <YoutubeIcon /> },
  ].filter((s) => s.url);

  return (
    <footer className="site-footer">
      <OrnamentBand className="footer-band" />
      <div className="footer-crest">
        <EmblemMark />
        <p className="footer-name">Мөлдір әлем</p>
      </div>

      {settings.footerVerse ? (
        <p className="footer-verse">
          {settings.footerVerse.split('\n').map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </p>
      ) : null}

      <Divider />

      <div className="footer-cols">
        <nav aria-label="Бөлімдер">
          <p className="footer-h">Бөлімдер</p>
          {PROJECTS.map((p) => (
            <Link key={p.slug} href={p.path}>
              {projectTitle(p)}
            </Link>
          ))}
          <Link href="/otinim">Өтінім тапсыру</Link>
        </nav>
        <nav aria-label="Турнир">
          <p className="footer-h">Турнир</p>
          <Link href="/dauys">Дауыс беру</Link>
          <Link href="/duels">Дуэльдер</Link>
          <Link href="/akyndar">Ақындар</Link>
          <Link href="/kitap">Кітаптар</Link>
        </nav>
        <div>
          <p className="footer-h">Байланыс</p>
          {phone ? <a href={`tel:+${'7' + phone.slice(1)}`}>{formatPhoneForDisplay(phone)}</a> : null}
          {settings.venue ? <span className="footer-venue">{settings.venue}</span> : null}
        </div>
      </div>

      {socials.length > 0 ? (
        <div className="socials">
          {socials.map((s) => (
            <a key={s.label} href={s.url} target="_blank" rel="noreferrer noopener" aria-label={s.label}>
              {s.icon}
              <span>{s.label}</span>
            </a>
          ))}
        </div>
      ) : null}

      <p className="footer-legal">
        © 2026, Алматы.
        {settings.authorName ? ` Жоба авторы: ${settings.authorName}` : ''}
        {settings.authorHandle ? ` (${settings.authorHandle})` : ''}
      </p>
      <p className="footer-legal">Қазақстан Жазушылар одағының қолдауымен</p>
      <p className="footer-ghost" aria-hidden="true">
        Мөлдір әлем
      </p>
    </footer>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TiktokIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <path d="M14 3v11.5a3.5 3.5 0 11-3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 3c.4 2.6 2.2 4.3 5 4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function YoutubeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10.5 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none" />
    </svg>
  );
}
