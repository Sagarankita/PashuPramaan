"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Beef, ChevronLeft, ChevronRight, ClipboardList, FlaskConical, HeartPulse, Leaf, Menu, Pause, Play, QrCode, ShieldCheck, Stethoscope, Tractor, UserRound, X } from "lucide-react";
import styles from "./landing.module.css";

const slides = [
  { image: "healthy-livestock", label: "CONNECTED LIVESTOCK CARE", title: <>Healthy livestock.<br /><em>Safer food.</em></>, description: "One connected journey for farmers, veterinarians and laboratories. Better records. Responsible care. Confidence from farm to food.", tag: "Animal health", detail: "Care begins with a connected record", icon: HeartPulse, alt: "Indian dairy farmers with healthy cows at their farm" },
  { image: "traceable-treatment", label: "CARE WITH ACCOUNTABILITY", title: <>Every treatment.<br /><em>A traceable record.</em></>, description: "Bring animal health histories, veterinary prescriptions and treatment records together, so every care decision has context.", tag: "Veterinary care", detail: "Every treatment is part of the story", icon: Stethoscope, alt: "Veterinarian examining a cow alongside a dairy farmer" },
  { image: "laboratory-verification", label: "EVIDENCE AT EVERY STEP", title: <>Better verification.<br /><em>Greater confidence.</em></>, description: "Connect withdrawal monitoring with laboratory testing and clearance checks to support safer milk and livestock produce dispatch.", tag: "Laboratory verification", detail: "From sample collection to recorded results", icon: FlaskConical, alt: "Laboratory technician inspecting a dairy sample" },
  { image: "farm-to-food", label: "PROVENANCE YOU CAN FOLLOW", title: <>From your farm.<br /><em>With confidence.</em></>, description: "Give every eligible dispatch a verifiable food safety passport, connecting produce with its recorded care and clearance history.", tag: "Food safety passport", detail: "A traceable journey, ready to verify", icon: QrCode, alt: "Farmer and dairy collection officer checking milk cans" },
];
const roles = [
  { name: "Farmer", label: "YOUR FARM, CONNECTED", icon: Tractor, text: "Know your herd. Record treatments, follow withdrawal periods and prepare eligible produce for dispatch.", action: "Farmer login" },
  { name: "Veterinarian", label: "INFORMED CLINICAL CARE", icon: Stethoscope, text: "Review patient histories, manage prescriptions and sign treatment records with stewardship in mind.", action: "Veterinarian login" },
  { name: "Laboratory", label: "EVIDENCE YOU CAN TRUST", icon: FlaskConical, text: "Receive samples, record test results and connect laboratory evidence to the food safety journey.", action: "Laboratory login" },
  { name: "Administrator", label: "THE CONNECTED PICTURE", icon: ShieldCheck, text: "Explore regional analytics, monitor antimicrobial use and review patterns across livestock health records.", action: "Administrator login" },
];
const services = [
  { icon: Beef, title: "Livestock registry", text: "A home for individual animal and flock records, with health histories that stay connected." },
  { icon: ClipboardList, title: "Treatment & prescriptions", text: "Record administrations and bring veterinary review into the treatment workflow." },
  { icon: HeartPulse, title: "Withdrawal monitoring", text: "Follow product-specific withdrawal periods and understand when clearance is due." },
  { icon: FlaskConical, title: "Laboratory testing", text: "Link sample receipt, testing and recorded results to the produce being verified." },
  { icon: QrCode, title: "Food safety passports", text: "Create QR-verifiable passports for dispatches that pass the required safety checks." },
  { icon: Leaf, title: "Stewardship & insights", text: "Explore medicine use, farm trends and regional patterns to support informed oversight." },
];
const steps = [ ["Register", "Build an animal or flock health record."], ["Record care", "Connect prescriptions and treatments."], ["Track clearance", "Follow withdrawal and testing status."], ["Verify & dispatch", "Issue a passport after safety checks."] ];
const faqs = [
  ["What is PashuPramaan?", "PashuPramaan connects livestock health management, veterinary treatment, antimicrobial stewardship and food safety provenance in one platform."],
  ["Who can use the portal?", "Farmers and animal owners, veterinarians, laboratory technicians and administrators can access their respective workspaces through the Login page."],
  ["What is a withdrawal period?", "It is the waiting period after a treatment before an animal’s milk, meat or other produce may be eligible for use. The portal tracks recorded product-specific clearance timelines; dispatch also depends on the required verification checks."],
  ["How does a food safety passport work?", "An eligible dispatch can receive a QR-verifiable passport linked to its recorded provenance and clearance information. The dispatch workflow checks eligibility before a passport is issued."],
];

export default function LandingPage() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [fontSize, setFontSize] = useState(1);
  const [menu, setMenu] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const pointerStart = useRef<number | null>(null);
  const autoplay = !paused && !hovered && !focused && !reducedMotion && !hidden;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    const visibility = () => setHidden(document.hidden);
    update(); visibility();
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    return () => { media.removeEventListener("change", update); document.removeEventListener("visibilitychange", visibility); };
  }, []);
  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setInterval(() => setActive(value => (value + 1) % slides.length), 7000);
    return () => window.clearInterval(timer);
  }, [autoplay, active]);
  const move = (direction: number) => { setActive(value => (value + direction + slides.length) % slides.length); setPaused(true); };
  const select = (index: number) => { setActive(index); setPaused(true); };
  const resetTilt = () => { heroRef.current?.style.setProperty("--pointer-x", "0px"); heroRef.current?.style.setProperty("--pointer-y", "0px"); };
  const CurrentIcon = slides[active].icon;

  return (
    <div className={`${styles.landing} ${contrast ? styles.contrast : ""}`} style={{ fontSize: `${fontSize}rem` }}>
      <div className={styles.utility}><div className={styles.utilityInner}>
        <span>Livestock health & food safety platform</span>
        <div className={styles.utilities}><a href="#main-content">Skip to main content</a><span className={styles.divider} /><button aria-label="Decrease text size" onClick={() => setFontSize(.95)}>A−</button><button aria-label="Reset text size" aria-pressed={fontSize === 1} onClick={() => setFontSize(1)}>A</button><button aria-label="Increase text size" onClick={() => setFontSize(1.15)}>A+</button><span className={styles.divider} /><button aria-pressed={contrast} onClick={() => setContrast(value => !value)}>High contrast</button></div>
      </div></div>
      <header className={styles.header}><div className={styles.headerInner}>
        <Link href="/" className={styles.brand} aria-label="PashuPramaan home"><span className={styles.brandMark}><Beef size={31} strokeWidth={1.5} /></span><span><strong>PashuPramaan <span lang="hi">पशु प्रमाण</span></strong><small>Connected care. Traceable food.</small></span></Link>
        <nav aria-label="Main navigation" className={`${styles.nav} ${menu ? styles.navOpen : ""}`}><a href="#about" onClick={() => setMenu(false)}>About</a><a href="#services" onClick={() => setMenu(false)}>Services</a><a href="#journey" onClick={() => setMenu(false)}>How it works</a><a href="#help" onClick={() => setMenu(false)}>Help</a></nav>
        <div className={styles.headerActions}><Link className={styles.login} href="/login" aria-label="Login to portal"><UserRound size={17} /> Login<span className={styles.loginSuffix}> to portal</span></Link><button className={styles.menuToggle} aria-label={menu ? "Close navigation" : "Open navigation"} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button></div>
      </div></header>
      <main id="main-content" tabIndex={-1}>
        <section ref={heroRef} className={styles.hero} aria-label="PashuPramaan highlights" aria-roledescription="carousel"
          onMouseEnter={() => setHovered(true)} onMouseLeave={() => { setHovered(false); resetTilt(); }}
          onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
          onPointerMove={event => { if (event.pointerType !== "mouse" || reducedMotion) return; const bounds = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--pointer-x", `${((event.clientX - bounds.left) / bounds.width - .5) * 16}px`); event.currentTarget.style.setProperty("--pointer-y", `${((event.clientY - bounds.top) / bounds.height - .5) * 10}px`); }}
          onPointerDown={event => { if (event.pointerType === "touch") pointerStart.current = event.clientX; }}
          onPointerUp={event => { if (event.pointerType === "touch" && pointerStart.current !== null) { const delta = event.clientX - pointerStart.current; if (Math.abs(delta) > 55) move(delta < 0 ? 1 : -1); pointerStart.current = null; } }}
          onKeyDown={event => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); } }}>
          <div className={styles.heroImages} aria-hidden="true">{slides.map((slide, index) => <div key={slide.image} className={`${styles.heroImage} ${index === active ? styles.imageActive : ""}`}><Image src={`/images/carousel/${slide.image}.png`} alt="" fill sizes="100vw" loading="eager" fetchPriority={index === 0 ? "high" : "auto"} className={styles.photo} /></div>)}</div>
          <div className={styles.heroShade} />
          <div className={styles.heroInner}>
            <div key={active} className={styles.heroCopy} role="group" aria-roledescription="slide" aria-label={`${active + 1} of ${slides.length}`}><p className={styles.heroEyebrow}><span /> {slides[active].label}</p><h1>{slides[active].title}</h1><p className={styles.heroDescription}>{slides[active].description}</p><div className={styles.heroButtons}><Link className={styles.goldButton} href="/login">Login to portal</Link><a className={styles.outlineButton} href="#services">Explore services</a></div><div className={styles.heroAssurance}><ShieldCheck size={17} /> Supporting responsible care, from farm to food</div></div>
            <div className={styles.floatingCard} aria-hidden="true"><span className={styles.floatIcon}><CurrentIcon size={25} /></span><div><small>THE CONNECTED JOURNEY</small><strong>{slides[active].tag}</strong><p>{slides[active].detail}</p></div><span className={styles.cardSeal}><ShieldCheck size={19} /></span></div>
          </div>
          <div className={styles.carouselBar}><div className={styles.carouselBarInner}><div className={styles.slideSelector}><span className={styles.slideCount}>0{active + 1}<span> / 04</span></span><div className={styles.dots} aria-label="Choose carousel slide">{slides.map((slide, index) => <button key={slide.image} className={active === index ? styles.dotActive : ""} aria-label={`Show slide ${index + 1}: ${slide.tag}`} aria-pressed={active === index} onClick={() => select(index)} />)}</div><span className={styles.slideCaption}>{slides[active].tag}</span></div><div className={styles.carouselControls}><button aria-label="Previous slide" onClick={() => move(-1)}><ChevronLeft size={18} /></button><button className={styles.pauseButton} aria-label={paused ? "Play slideshow" : "Pause slideshow"} onClick={() => setPaused(!paused)}>{paused ? <Play size={13} /> : <Pause size={13} />}<span>{paused ? "Play" : "Pause"}</span></button><button aria-label="Next slide" onClick={() => move(1)}><ChevronRight size={18} /></button></div></div></div>
          <span className={styles.srOnly} aria-live="polite" aria-atomic="true">{!autoplay ? `Slide ${active + 1} of 4: ${slides[active].tag}. ${slides[active].alt}` : ""}</span>
        </section>
        <div className={styles.infoStrip}><div><span className={styles.infoLabel}><Leaf size={15} /> OUR PURPOSE</span><p>Healthier herds. Responsible medicine use. A more traceable food journey.</p><a href="#journey">See how it connects</a></div></div>
        <section id="portals" className={`${styles.section} ${styles.portalSection}`}><div className={styles.sectionHeading}><span className={styles.eyebrow}>PORTAL ACCESS</span><h2>Your role. Your workspace.</h2><p>One connected platform, with the right tools for every part of the journey.</p></div><div className={styles.roleGrid}>{roles.map(role => <article key={role.name} className={styles.roleCard}><span className={styles.roleIcon}><role.icon size={27} strokeWidth={1.6} /></span><small>{role.label}</small><h3>{role.name}</h3><p>{role.text}</p><Link href="/login">{role.action}</Link></article>)}</div></section>
        <section id="about" className={styles.aboutSection}><div className={styles.aboutInner}><div className={styles.aboutPhoto}><Image src="/images/carousel/healthy-livestock.png" alt="Farmers caring for livestock on an Indian dairy farm" fill sizes="(max-width: 800px) 100vw, 45vw" /><div className={styles.photoCaption}><Leaf size={22} /><span>Better care starts<br /><strong>with connected information.</strong></span></div></div><div className={styles.aboutCopy}><span className={styles.eyebrow}>ABOUT PASHUPRAMAAN</span><h2>Care for the animal.<br />Confidence in the produce.</h2><p>Animal health and food safety are part of the same story. PashuPramaan brings that story together, from a farm’s first health record to a verified produce dispatch.</p><p>Farmers, veterinarians, laboratories and administrators work from connected records, making treatment histories, withdrawal periods and verification easier to follow.</p><div className={styles.aboutPoints}><span><ShieldCheck size={21} /> Accountable treatment records</span><span><QrCode size={21} /> Verifiable dispatch provenance</span></div><a href="#journey" className={styles.greenButton}>Understand the journey</a></div></div></section>
        <section id="services" className={styles.section}><div className={styles.sectionHeading}><span className={styles.eyebrow}>PLATFORM SERVICES</span><h2>Every step, better connected.</h2><p>Practical tools for everyday livestock care and the checks that follow.</p></div><div className={styles.serviceGrid}>{services.map(service => <article className={styles.serviceCard} key={service.title}><service.icon size={27} strokeWidth={1.6} /><h3>{service.title}</h3><p>{service.text}</p></article>)}</div></section>
        <section id="journey" className={styles.journeySection}><div className={styles.section}><div className={styles.sectionHeading}><span className={styles.eyebrow}>ONE CONTINUOUS JOURNEY</span><h2>From the first record<br />to a traceable dispatch.</h2><p>Care, clearance and provenance, connected at each step.</p></div><ol className={styles.steps}>{steps.map(([title, text], index) => <li key={title}><span className={styles.stepNumber}>{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol><div className={styles.journeyNote}><ShieldCheck size={20} /><p>Dispatch eligibility depends on the required safety checks, including recorded withdrawal and verification status.</p></div></div></section>
        <section id="help" className={`${styles.section} ${styles.helpSection}`}><div><span className={styles.eyebrow}>HELP & GUIDANCE</span><h2>A little clarity,<br />before you begin.</h2><p>Learn how the platform supports your role and the records behind every dispatch.</p><Link href="/login" className={styles.greenButton}>Access your workspace</Link></div><div className={styles.faqs}>{faqs.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>
      </main>
      <footer className={styles.footer}><div className={styles.footerInner}><div className={styles.footerBrand}><div><Beef size={29} /><strong>PashuPramaan <span lang="hi">पशु प्रमाण</span></strong></div><p>Connected care. Traceable food.<br />For a healthier livestock ecosystem.</p></div><div><h3>Discover</h3><a href="#about">About the platform</a><a href="#services">Our services</a><a href="#journey">How it works</a></div><div><h3>Portal access</h3><Link href="/login">Login to portal</Link><a href="#portals">Find your workspace</a><a href="#help">Frequently asked questions</a></div></div><div className={styles.footerBottom}><span>© {new Date().getFullYear()} PashuPramaan</span><span>Livestock health · Antimicrobial stewardship · Food safety</span><a href="#main-content">Back to top</a></div></footer>
    </div>
  );
}
