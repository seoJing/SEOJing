import { IoLogoGithub, IoLogoInstagram, IoLogoRss } from "react-icons/io5";
import { SiNotion } from "react-icons/si";
import { profile } from "@/features/resume/content/site";
import { siteLinks } from "../header/header.constants";

export default function Footer() {
  return (
    <footer className="journal-footer">
      <div>
        <strong>
          © {new Date().getFullYear()} {profile.nameEn}
        </strong>
        <nav aria-label="하단 메뉴">
          {siteLinks.map((link) => (
            <a href={link.href} key={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="journal-footer__social">
          {profile.socials.map(({ label, href }) => {
            const Icon =
              label === "GitHub"
                ? IoLogoGithub
                : label === "Instagram"
                  ? IoLogoInstagram
                  : SiNotion;
            return (
              <a
                key={href}
                href={href}
                aria-label={label}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon aria-hidden />
              </a>
            );
          })}
          <a href="/rss.xml" aria-label="RSS 구독">
            <IoLogoRss aria-hidden />
          </a>
        </div>
      </div>
    </footer>
  );
}
